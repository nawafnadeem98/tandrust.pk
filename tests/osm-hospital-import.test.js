const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createPunjabHospitalQuery,
  deduplicateOsmHospitals,
  mapOsmHospital,
} = require("../lib/osmHospitalImporter");
const {
  getReverseGeocodeCacheKey,
  mapPunjabReverseGeocodeResult,
} = require("../lib/hospitalGeocoding");

test("Punjab OSM query targets hospital features in the Punjab boundary", () => {
  const query = createPunjabHospitalQuery();
  assert.match(query, /area\(3600357988\)/);
  assert.match(query, /amenity.*hospital/);
  assert.match(query, /healthcare.*hospital/);
});

test("OSM mapping preserves sourced details without inventing phone or service data", () => {
  const mapped = mapOsmHospital({
    type: "way",
    id: 123,
    timestamp: "2025-01-02T03:04:05Z",
    center: { lat: 31.5, lon: 74.3 },
    tags: {
      name: "Example Hospital",
      "operator:type": "public",
      "addr:city": "Lahore",
      "addr:city:en": "Lahore",
      "addr:street": "Example Road",
      phone: "+92 42 1234567",
      "healthcare:speciality": "cardiology; neurology",
      emergency: "24/7",
    },
  }, new Date("2025-02-01T00:00:00Z"));

  assert.equal(mapped.name, "Example Hospital");
  assert.equal(mapped.city, "Lahore");
  assert.equal(mapped.phone, "+92 42 1234567");
  assert.equal(mapped.hospitalCategories, "GOVERNMENT");
  assert.equal(mapped.specializations, "cardiology,neurology");
  assert.equal(mapped.isVerified, false);
  assert.equal(mapped.isEmergency24x7, true);
  assert.equal(mapped.sourceRecordId, "way/123");
  assert.equal(mapped.address, "Example Road");
  assert.equal(mapped.availableServices, "Emergency: 24/7");
});

test("unnamed OSM hospital features are skipped instead of given generated names", () => {
  assert.equal(mapOsmHospital({ type: "node", id: 9, tags: { amenity: "hospital" } }), null);
});

test("known Urdu and variant city tags normalize to the directory city name", () => {
  const mapped = mapOsmHospital({
    type: "node",
    id: 124,
    tags: { name: "Example Hospital", "addr:city:en": "Faislabad" },
  });
  assert.equal(mapped.city, "Faisalabad");
});

test("operator ownership tags classify government records only when explicitly present", () => {
  const mapped = mapOsmHospital({
    type: "node",
    id: 125,
    tags: { name: "Example Hospital", operator: "Government of Punjab" },
  });
  assert.equal(mapped.hospitalCategories, "GOVERNMENT");
});

test("nearby duplicate OSM features collapse while distinct same-name hospitals remain", () => {
  const first = mapOsmHospital({
    type: "node",
    id: 126,
    lat: 31.4,
    lon: 73.1,
    tags: { name: "Example Hospital", "addr:city": "Faisalabad", "addr:street": "Main Road" },
  });
  const duplicate = mapOsmHospital({
    type: "way",
    id: 127,
    center: { lat: 31.4002, lon: 73.1002 },
    tags: { name: "Example Hospital", "addr:city": "Faisalabad", "addr:street": "Main Road", phone: "123" },
  });
  const separate = mapOsmHospital({
    type: "node",
    id: 128,
    lat: 31.5,
    lon: 73.2,
    tags: { name: "Example Hospital", "addr:city": "Faisalabad", "addr:street": "Main Road" },
  });

  const unique = deduplicateOsmHospitals([first, duplicate, separate]);
  assert.equal(unique.length, 2);
  assert.equal(unique.some((hospital) => hospital.sourceRecordId === "way/127"), true);
});

test("reverse geocoding accepts only Punjab, Pakistan places and normalizes city names", () => {
  const place = mapPunjabReverseGeocodeResult({
    address: {
      country_code: "pk",
      state: "Punjab",
      city: "فیصل آباد",
      county: "Faisalabad District",
      suburb: "Gulberg",
    },
  });
  assert.deepEqual(place, { city: "Faisalabad", district: "Faisalabad", area: "Gulberg", address: "" });
  assert.equal(mapPunjabReverseGeocodeResult({ address: { country_code: "pk", state: "Sindh", city: "Karachi" } }), null);
});

test("reverse geocoding recognizes city-level Punjab tehsils and street addresses", () => {
  const place = mapPunjabReverseGeocodeResult({
    address: {
      country_code: "pk",
      state: "Punjab",
      subdistrict: "Faisalabad City Tehsil",
      district: "Faisalabad District",
      road: "Jail Road",
      postcode: "38000",
    },
  });
  assert.deepEqual(place, { city: "Faisalabad", district: "Faisalabad", area: "", address: "Jail Road, 38000" });
});

test("reverse geocoding preserves district-only matches without claiming a city", () => {
  const place = mapPunjabReverseGeocodeResult({
    address: {
      country_code: "pk",
      state: "Punjab",
      district: "Lahore District",
    },
  });
  assert.deepEqual(place, { city: "", district: "Lahore", area: "", address: "" });
});

test("reverse geocoding cache keys ignore minor coordinate precision noise", () => {
  assert.equal(
    getReverseGeocodeCacheKey(31.4492173, 73.081478),
    getReverseGeocodeCacheKey(31.449218, 73.081479)
  );
});
