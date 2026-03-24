import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import Weather from "./Weather";
import axios from "axios";

jest.mock("axios");

process.env.REACT_APP_API_URL = "http://test-api.com";

const mockWeatherData = {
  city: "London",
  temperature: 22,
  condition: "Clear",
  humidity: 65,
  wind_speed: 5.2,
  lat: 51.5074,
  lon: -0.1278,
  icon: "clear.png",
};

describe("Weather", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("shows loading state initially", () => {
    axios.get.mockImplementation(() => new Promise(() => {}));

    render(<Weather city="London" />);

    expect(screen.getByText("Loading weather...")).toBeInTheDocument();
  });

  test("displays weather data after successful fetch", async () => {
    axios.get.mockResolvedValue({ data: mockWeatherData });

    render(<Weather city="London" />);

    await waitFor(() => {
      expect(screen.getByText("London")).toBeInTheDocument();
    });

    expect(screen.getByText("22 °C")).toBeInTheDocument();
    expect(screen.getByText(/Condition: Clear/)).toBeInTheDocument();
    expect(screen.getByText("65%")).toBeInTheDocument();
    expect(screen.getByText("5.2 m/s")).toBeInTheDocument();
  });

  test("shows error message when API fails", async () => {
    axios.get.mockRejectedValue(new Error("API Error"));

    render(<Weather city="InvalidCity" />);

    await waitFor(() => {
      expect(
        screen.getByText("Failed to fetch weather")
      ).toBeInTheDocument();
    });
  });

  test("does not fetch data when city is not provided", () => {
    render(<Weather city={null} />);
    expect(axios.get).not.toHaveBeenCalled();
  });

  test("calls onWeatherData callback with coordinates", async () => {
    const mockCallback = jest.fn();

    axios.get.mockResolvedValue({ data: mockWeatherData });

    render(
      <Weather city="London" onWeatherData={mockCallback} />
    );

    await waitFor(() => {
      expect(mockCallback).toHaveBeenCalledWith({
        lat: 51.5074,
        lon: -0.1278,
      });
    });
  });
});