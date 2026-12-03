const { normalizeCity } = require("./osmHospitalImporter");
const { PUNJAB_HOSPITAL_CITIES } = require("./punjabHospitalCities");

function getCityFromSubdistrict(subdistrict) {
  if (!subdistrict) return "";
  const escapedCities = PUNJAB_HOSPITAL_CITIES.map((city) =>
    city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  const match = PUNJAB_HOSPITAL_CITIES.find((city, index) =>
    new RegExp(`\\b${escapedCities[index]}(?:\\s+city)?\\s+tehsil\\b`, "i").test(subdistrict)
  );
  return match || "";
}

function mapPunjabReverseGeocodeResult(result) {
  const address = result?.address || {};
  const countryCode = (address.country_code || "").toLowerCase();
  const provinceCode = address["ISO3166-2-lvl4"] || "";
  const province = (address.state || "").toLowerCase();
  if (countryCode !== "pk" || (provinceCode !== "PK-PB" && province !== "punjab")) return null;

  const city = [
    address.city,
    address.town,
    address.village,
    address.municipality,
  ].find((value) => typeof value === "string" && value.trim());
  const cityName = city || getCityFromSubdistrict(address.subdistrict);

  const district = [address.district, address.county, address.state_district]
    .find((value) => typeof value === "string" && value.trim())
    ?.replace(/\s+District$/i, "")
    .trim() || "";
  const area = address.suburb || address.neighbourhood || "";
  const streetAddress = [
    address.house_number,
    address.road,
    address.postcode,
  ].filter(Boolean).join(", ");
  if (!cityName && !district && !area && !streetAddress) return null;

  return {
    city: cityName ? normalizeCity(cityName) : "",
    district,
    area,
    address: streetAddress,
  };
}

function getReverseGeocodeCacheKey(latitude, longitude) {
  return `${Number(latitude).toFixed(5)},${Number(longitude).toFixed(5)}`;
}

module.exports = { getReverseGeocodeCacheKey, mapPunjabReverseGeocodeResult };
