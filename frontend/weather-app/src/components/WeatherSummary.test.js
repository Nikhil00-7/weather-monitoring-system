import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import WeatherSummary from "./WeatherSummary";
import axios from "axios";

jest.mock("axios");

process.env.REACT_APP_API_URL = "http://test-api.com";

const mockSummary =
  "Expect sunny skies with temperatures around 22°C. Light winds expected throughout the day.";

describe("WeatherSummary", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("shows loading state while fetching", () => {
    axios.get.mockImplementation(() => new Promise(() => {}));

    render(<WeatherSummary city="London" />);

    expect(
      screen.getByText("Generating AI weather summary...")
    ).toBeInTheDocument();
  });

  test("displays summary after successful fetch", async () => {
    axios.get.mockResolvedValue({
      data: { summary: mockSummary },
    });

    render(<WeatherSummary city="London" />);

    await waitFor(() => {
      expect(
        screen.getByText("🤖 AI Weather Insights")
      ).toBeInTheDocument();
    });

    expect(screen.getByText(mockSummary)).toBeInTheDocument();
  });

  test("shows error message when API fails", async () => {
    axios.get.mockRejectedValue(new Error("API Error"));

    render(<WeatherSummary city="London" />);

    await waitFor(() => {
      expect(
        screen.getByText("Failed to fetch weather summary.")
      ).toBeInTheDocument();
    });
  });

  test("does not fetch data when city is not provided", () => {
    render(<WeatherSummary city={null} />);
    expect(axios.get).not.toHaveBeenCalled();
  });

  test("renders nothing when summary is empty", async () => {
    axios.get.mockResolvedValue({ data: { summary: "" } });

    render(<WeatherSummary city="London" />);

    await waitFor(() => {
      expect(
        screen.queryByText("🤖 AI Weather Insights")
      ).not.toBeInTheDocument();
    });
  });

  test("refetches data when city changes", async () => {
    axios.get.mockResolvedValue({
      data: { summary: mockSummary },
    });

    const { rerender } = render(
      <WeatherSummary city="London" />
    );

    await waitFor(() => {
      expect(axios.get).toHaveBeenCalledTimes(1);
    });

    rerender(<WeatherSummary city="Paris" />);

    await waitFor(() => {
      expect(axios.get).toHaveBeenCalledTimes(2);
    });

    expect(axios.get).toHaveBeenLastCalledWith(
      "http://test-api.com/weather/summary?city=Paris"
    );
  });
});