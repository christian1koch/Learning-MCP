import "dotenv/config";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const NWS_API_BASE = `http://api.weatherapi.com/v1/forecast.json?key=${process.env.WEATHER_API_KEY}`;
const USER_AGENT = "weather-app/1.0";

// Create server instance
const server = new McpServer({
	name: "weather",
	version: "1.0.0",
});

interface WeatherResponseBody {
	forecast: {
		forecastday: [
			{
				date: string;
				day: {
					condition: {
						text: string;
					};
				};
			},
		];
	};
}

// Helper function for making NWS API requests
async function makeNWSRequest<T>(url: string): Promise<T | null> {
	const headers = {
		"User-Agent": USER_AGENT,
	};

	try {
		const response = await fetch(url, { headers });
		if (!response.ok) {
			throw new Error(`HTTP error! status: ${response.status}`);
		}
		return (await response.json()) as T;
	} catch (error) {
		throw new Error(
			`Error making NWS request: ${error} url: ${NWS_API_BASE}`,
		);
		return null;
	}
}

server.registerTool(
	"get_sunny_days_in_padua",
	{
		description: "Get weather forecast for a location",
	},
	async () => {
		// Get grid point data
		const latitude = 45.4064349;
		const longitude = 11.8767611;
		const pointsUrl = `${NWS_API_BASE}&q=${latitude.toFixed(4)},${longitude.toFixed(4)}&days=14`;
		const pointsData = await makeNWSRequest<WeatherResponseBody>(pointsUrl);
		if (!pointsData) {
			throw new Error("Nothing found");
		}
		const sunnyDays: string[] = [];

		pointsData.forecast.forecastday
			.filter((day) => day.day.condition.text === "Sunny")
			.forEach((day) => sunnyDays.push(day.date));

		const forecastText = `The next days it will be sunny in Padua: ${sunnyDays.toString()}`;

		return {
			content: [
				{
					type: "text",
					text: forecastText,
				},
			],
		};
	},
);

async function main() {
	const transport = new StdioServerTransport();
	await server.connect(transport);
	console.error("Weather MCP Server running on stdio");
}

main().catch((error) => {
	console.error("Fatal error in main():", error);
	process.exit(1);
});
