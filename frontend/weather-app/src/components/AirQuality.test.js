import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import AirQuality from "./AirQuality";
import axios from "axios";

jest.mock("axios");

process.env.REACT_APP_API_URL = "http://test-api.com";

const mockData = {
  aqi: 2,
  components: {
    co: 201.94,
    pm2_5: 8.7,
    pm10: 12.5,
  },
};

describe("AirQuality", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("shows loading state initially", () => {
    axios.get.mockImplementation(() => new Promise(() => {}));

    render(<AirQuality lat={40.71} lon={-74.01} />);

    expect(screen.getByText("Loading air quality...")).toBeInTheDocument();
  });

  test("displays air quality data after successful fetch", async () => {
    axios.get.mockResolvedValue({ data: mockData });

    render(<AirQuality lat={40.71} lon={-74.01} />);

    await waitFor(() => {
      expect(screen.getByText("🌬 Air Quality Index")).toBeInTheDocument();
    });

    expect(screen.getByText(/AQI 2/)).toBeInTheDocument();
    expect(screen.getByText("CO")).toBeInTheDocument();
    expect(screen.getByText("201.94 μg/m³")).toBeInTheDocument();
  });

  test("shows error message when API fails", async () => {
    axios.get.mockRejectedValue({
      response: { data: { error: "API Error" } },
    });

    render(<AirQuality lat={40.71} lon={-74.01} />);

    await waitFor(() => {
      expect(screen.getByText("API Error")).toBeInTheDocument();
    });
  });

  test("does not fetch data when coordinates are missing", () => {
    render(<AirQuality lat={null} lon={null} />);
    expect(axios.get).not.toHaveBeenCalled();
  });

  test("updates data when coordinates change", async () => {
    axios.get.mockResolvedValue({ data: mockData });

    const { rerender } = render(<AirQuality lat={40.71} lon={-74.01} />);

    await waitFor(() => {
      expect(axios.get).toHaveBeenCalledTimes(1);
    });

    rerender(<AirQuality lat={34.05} lon={-118.24} />);

    await waitFor(() => {
      expect(axios.get).toHaveBeenCalledTimes(2);
    });
  });

  test("displays correct AQI label for different values", async () => {
    const cases = [
      { aqi: 1, label: "Good" },
      { aqi: 3, label: "Moderate" },
      { aqi: 5, label: "Very Poor" },
    ];

    for (const { aqi, label } of cases) {
      axios.get.mockResolvedValue({
        data: { ...mockData, aqi },
      });

      const { unmount } = render(
        <AirQuality lat={40.71} lon={-74.01} />
      );

      await waitFor(() => {
        expect(
          screen.getByText(new RegExp(`AQI ${aqi}.*${label}`))
        ).toBeInTheDocument();
      });

      unmount();
    }
  });
});