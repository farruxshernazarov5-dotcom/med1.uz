import { describe, expect, it } from "vitest";
import { aqiLevel, healthWeatherAdvice, parseKpForecast, parseWeather, uvLevel, weatherLabel } from "./healthWeather";

describe("health weather sources and scales", () => {
  it("uses all six US AQI bands", () => {
    expect(aqiLevel(50).label).toBe("toza havo");
    expect(aqiLevel(100).label).toBe("o‘rtacha");
    expect(aqiLevel(150).label).toBe("sezgir guruhlar uchun zararli");
    expect(aqiLevel(200).label).toBe("zararli");
    expect(aqiLevel(300).label).toBe("juda zararli");
    expect(aqiLevel(301).label).toBe("xavfli");
  });

  it("parses real Open-Meteo hourly and ten-day fields", () => {
    const result = parseWeather({
      current: { time: "2026-12-12T10:00", temperature_2m: 4.1, apparent_temperature: 1.5, relative_humidity_2m: 75, weather_code: 3, pressure_msl: 1024.5, wind_speed_10m: 3, wind_gusts_10m: 13.7, uv_index: 1.25 },
      hourly: { time: ["2026-12-12T10:00"], temperature_2m: [4.1], weather_code: [3], uv_index: [1.25], precipitation_probability: [10] },
      daily: { time: ["2026-12-12"], temperature_2m_min: [-1], temperature_2m_max: [8], weather_code: [3], sunrise: ["2026-12-12T07:43"], sunset: ["2026-12-12T17:07"], uv_index_max: [2] },
    });
    expect(result.temp).toBe(4.1);
    expect(result.hourly?.[0].precipitationProbability).toBe(10);
    expect(result.daily?.[0]).toMatchObject({ min: -1, max: 8, uvMax: 2 });
  });

  it("keeps NOAA observed and predicted Kp points separate", () => {
    const points = parseKpForecast([
      { time_tag: "2026-12-12T06:00:00", kp: 2.33, observed: "observed" },
      { time_tag: "2026-12-12T09:00:00", kp: 4, observed: "predicted" },
      { time_tag: "bad", kp: "not-a-number" },
    ]);
    expect(points).toHaveLength(2);
    expect(points[0]).toMatchObject({ kp: 2.33, observed: true });
    expect(points[1]).toMatchObject({ kp: 4, observed: false });
  });

  it("labels UV and weather without inventing a condition", () => {
    expect(uvLevel(2)).toBe("past");
    expect(uvLevel(6)).toBe("yuqori");
    expect(weatherLabel(3)).toBe("Bulutli");
    expect(weatherLabel(undefined)).toBe("Ob-havo ma’lumoti yo‘q");
  });

  it("shows advice for every abnormal indicator instead of hiding lower-priority alerts", () => {
    const advice = healthWeatherAdvice({ temp: 31, uv: 3, aqi: 51, kp: 4, hourly: [], daily: [], kpForecast: [] });
    expect(advice.map(item => item.metric)).toEqual(["weather", "weather", "aqi", "kp"]);
    expect(advice).toHaveLength(4);
  });

  it("does not invent warnings at normal values", () => {
    expect(healthWeatherAdvice({ temp: 20, uv: 2, aqi: 50, kp: 3.9, hourly: [], daily: [], kpForecast: [] })).toEqual([]);
  });
});
