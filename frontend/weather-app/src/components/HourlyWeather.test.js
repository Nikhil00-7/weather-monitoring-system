import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import HourlyWeather from "./HourlyWeather";
import axios from "axios";

jest.mock("chart.js", () => ({
  Chart: { register: jest.fn() },
  CategoryScale: {},
  LinearScale: {},
  PointElement: {},
  LineElement: {},
  Title: {},
  Tooltip: {},
  Legend: {},
}));

jest.mock("react-chartjs-2", () => ({
  Line: () => <div data-testid="chart" />,
}));

process.env.REACT_APP_API_URL = "http://test-api.com";

const mockHourlyData = {
  hourly: [
    {
      time: "12:00",
      temp: 22,
      condition: "Sunny",
      icon: "sun.png",
    },
    {
      time: "13:00",
      temp: 24,
      condition: "Partly Cloudy",
      icon: "cloud.png",
    },
    {
      time: "14:00",
      temp: 23,
      condition: "Sunny",
      icon: "sun.png",
    },
  ],
};

describe("HourlyWeather", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("displays hourly weather data after successful fetch", async () => {
    axios.get.mockResolvedValue({ data: mockHourlyData });

    render(<HourlyWeather city="London" />);

    await waitFor(() => {
      expect(screen.getByText("Hourly Forecast")).toBeInTheDocument();
    });

    // Specific checks that won't fail due to duplicates
    expect(screen.getByText("12:00")).toBeInTheDocument();
    expect(screen.getByText("22°C")).toBeInTheDocument();
    expect(screen.getByText("13:00")).toBeInTheDocument();
    expect(screen.getByText("24°C")).toBeInTheDocument();
    expect(screen.getByText("14:00")).toBeInTheDocument();
    expect(screen.getByText("23°C")).toBeInTheDocument();

    // "Sunny" appears twice → use getAllByText
    const sunnyElements = screen.getAllByText("Sunny");
    expect(sunnyElements).toHaveLength(2);

    expect(screen.getByText("Partly Cloudy")).toBeInTheDocument();
  });

  test("renders chart with temperature data", async () => {
    axios.get.mockResolvedValue({ data: mockHourlyData });

    render(<HourlyWeather city="London" />);

    await waitFor(() => {
      expect(screen.getByText("Hourly Forecast")).toBeInTheDocument();
    });

    // ✅ FIXED: Use data-testid instead of getByRole("img")
    const chart = screen.getByTestId("chart");
    expect(chart).toBeInTheDocument();
  });

  test("displays weather conditions", async () => {
    axios.get.mockResolvedValue({ data: mockHourlyData });

    render(<HourlyWeather city="London" />);

    await waitFor(() => {

      const sunnyElements = screen.getAllByText("Sunny");
      expect(sunnyElements.length).toBeGreaterThan(0);

      expect(screen.getByText("Partly Cloudy")).toBeInTheDocument();
    });
  });
});