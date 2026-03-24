import pytest
from unittest.mock import patch
from datetime import datetime
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from weather_service import (          # This imports from weather_utils.py
    get_current_weather,
    get_forecast,
    get_hourly,
    get_historical,
    get_air_quality,
    generate_ai_summary,
)


MOCK_CURRENT = {
    "cod": 200,
    "name": "London",
    "main": {"temp": 15.5, "humidity": 72},
    "weather": [{"main": "Clouds", "icon": "04d"}],
    "wind": {"speed": 4.2},
    "coord": {"lat": 51.51, "lon": -0.13},
}

MOCK_FORECAST = {
    "cod": "200",
    "list": [
        {"dt_txt": "2026-03-25 12:00:00", "main": {"temp": 16.0}, "weather": [{"main": "Clear", "icon": "01d"}]},
        {"dt_txt": "2026-03-25 15:00:00", "main": {"temp": 17.5}, "weather": [{"main": "Clouds", "icon": "03d"}]},
        {"dt_txt": "2026-03-26 12:00:00", "main": {"temp": 14.0}, "weather": [{"main": "Rain", "icon": "10d"}]},
        {"dt_txt": "2026-03-27 12:00:00", "main": {"temp": 13.0}, "weather": [{"main": "Clear", "icon": "01d"}]},
        {"dt_txt": "2026-03-28 12:00:00", "main": {"temp": 15.0}, "weather": [{"main": "Clouds", "icon": "02d"}]},
        {"dt_txt": "2026-03-29 12:00:00", "main": {"temp": 12.0}, "weather": [{"main": "Rain", "icon": "10d"}]},
    ]
}

MOCK_AIR_QUALITY = {
    "list": [{
        "main": {"aqi": 2},
        "components": {"pm2_5": 12.5, "pm10": 25.3, "no2": 8.1}
    }]
}

MOCK_HISTORICAL = {"current": {"temp": 14.2}}

# ==================== TESTS ====================

@patch("weather_service.requests.get")
def test_get_current_weather_success(mock_get):
    mock_get.return_value.json.return_value = MOCK_CURRENT
    result = get_current_weather("London")
    assert result["city"] == "London"
    assert result["temperature"] == 15.5
    assert result["condition"] == "Clouds"


@patch("weather_service.requests.get")
def test_get_current_weather_not_found(mock_get):
    mock_get.return_value.json.return_value = {"cod": 404, "message": "city not found"}
    result = get_current_weather("InvalidCity")
    assert "error" in result


@patch("weather_service.requests.get")
def test_get_forecast_success(mock_get):
    mock_get.return_value.json.return_value = MOCK_FORECAST
    result = get_forecast("London")
    assert len(result) == 5
    assert result[0]["date"] == "2026-03-25"
    assert result[0]["condition"] == "Clear"


@patch("weather_service.requests.get")
def test_get_hourly_success(mock_get):
    mock_get.return_value.json.return_value = MOCK_FORECAST
    result = get_hourly("London")
    assert len(result) == 6  
    assert result[0]["time"] == "12:00"


@patch("weather_service.requests.get")
def test_get_air_quality_success(mock_get):
    mock_get.return_value.json.return_value = MOCK_AIR_QUALITY
    result = get_air_quality(51.51, -0.13)
    assert result["aqi"] == 2


@patch("weather_service.requests.get")
def test_get_historical_success(mock_get):
    mock_get.return_value.json.return_value = MOCK_HISTORICAL
    result = get_historical(51.51, -0.13)
    assert len(result) == 5


def test_generate_ai_summary_hot():
    current = {"city": "Delhi", "temperature": 40, "humidity": 30, "condition": "Clear", "wind_speed": 3}
    summary = generate_ai_summary(current, [], [])
    assert "extremely hot" in summary.lower()


def test_generate_ai_summary_pleasant():
    current = {"city": "London", "temperature": 22, "humidity": 60, "condition": "Clear", "wind_speed": 5}
    hourly = [{"temp": 20}, {"temp": 24}]
    forecast = [{"condition": "Clouds", "temp": 21}]
    summary = generate_ai_summary(current, hourly, forecast)
    assert "pleasant" in summary.lower() or "good time" in summary.lower()


def test_generate_ai_summary_no_data():
    summary = generate_ai_summary(None, [], [])
    assert "not available" in summary.lower()