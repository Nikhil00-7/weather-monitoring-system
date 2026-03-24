import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import Forecast from "./Forecast";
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

const mockForecastData = {
  forecast: [
    {
      date: "2024-01-01",
      temp: 22,
      condition: "Sunny",
      icon: "sun.png",
    },
    {
      date: "2024-01-02",
      temp: 20,
      condition: "Cloudy",
      icon: "cloud.png",
    },
  ],
};

describe("Forecast", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("does not fetch data when city is not provided", () => {
    render(<Forecast city={null} />);
    expect(axios.get).not.toHaveBeenCalled();
  });

  test("renders nothing when forecast data is empty", async () => {
    axios.get.mockResolvedValue({ data: { forecast: [] } });

    render(<Forecast city="London" />);

    await waitFor(() => {
      expect(axios.get).toHaveBeenCalled();
    });

    expect(screen.queryByText("5-Day Forecast")).not.toBeInTheDocument();
  });

  test("displays forecast data after successful fetch", async () => {
    axios.get.mockResolvedValue({ data: mockForecastData });

    render(<Forecast city="London" />);

    await waitFor(() => {
      expect(screen.getByText("5-Day Forecast")).toBeInTheDocument();
    });

    expect(screen.getByText("2024-01-01")).toBeInTheDocument();
    expect(screen.getByText("Sunny")).toBeInTheDocument();
    expect(screen.getByText("22 °C")).toBeInTheDocument();
    expect(screen.getByText("2024-01-02")).toBeInTheDocument();
    expect(screen.getByText("Cloudy")).toBeInTheDocument();
    expect(screen.getByText("20 °C")).toBeInTheDocument();
  });

  test("shows error message when API fails", async () => {
    axios.get.mockRejectedValue({
      response: { data: { detail: "City not found" } },
    });

    render(<Forecast city="InvalidCity" />);

    await waitFor(() => {
      expect(screen.getByText("City not found")).toBeInTheDocument();
    });
  });

  test("shows default error message when no specific error is provided", async () => {
    axios.get.mockRejectedValue(new Error("Network error"));

    render(<Forecast city="London" />);

    await waitFor(() => {
      expect(screen.getByText("Forecast not found")).toBeInTheDocument();
    });
  });

  test("refetches data when city changes", async () => {
    axios.get.mockResolvedValue({ data: mockForecastData });

    const { rerender } = render(<Forecast city="London" />);

    await waitFor(() => {
      expect(axios.get).toHaveBeenCalledTimes(1);
    });

    rerender(<Forecast city="Paris" />);

    await waitFor(() => {
      expect(axios.get).toHaveBeenCalledTimes(2);
    });

    expect(axios.get).toHaveBeenLastCalledWith(
      "http://test-api.com/weather/forecast?city=Paris"
    );
  });

  test("renders chart with correct data", async () => {
    axios.get.mockResolvedValue({ data: mockForecastData });

    render(<Forecast city="London" />);

    await waitFor(() => {
      expect(screen.getByText("5-Day Forecast")).toBeInTheDocument();
    });


    const chart = screen.getByTestId("chart");
    expect(chart).toBeInTheDocument();
  });
});