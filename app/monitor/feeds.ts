export type Layer = "quake" | "natural";

export type Signal = {
  id: string;
  layer: Layer;
  title: string;
  detail: string;
  time: string;
  lon: number;
  lat: number;
  url: string;
};

export type Feed = { layer: Layer; ok: boolean; signals: Signal[] };

type QuakeResponse = {
  features: {
    id: string;
    properties: { mag: number; place: string | null; time: number; url: string };
    geometry: { coordinates: number[] };
  }[];
};

type NaturalResponse = {
  events: {
    id: string;
    title: string;
    link: string;
    categories: { title: string }[];
    geometry: { date: string; type: string; coordinates: unknown }[];
  }[];
};

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    next: { revalidate: 300 },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json() as Promise<T>;
}

async function quakes(): Promise<Feed> {
  try {
    const data = await getJson<QuakeResponse>(
      "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson",
    );
    const signals = data.features.map((item) => ({
      id: item.id,
      layer: "quake" as const,
      title: item.properties.place ?? "Unnamed location",
      detail: `Magnitude ${item.properties.mag.toFixed(1)}`,
      time: new Date(item.properties.time).toISOString(),
      lon: item.geometry.coordinates[0],
      lat: item.geometry.coordinates[1],
      url: item.properties.url,
    }));
    return { layer: "quake", ok: true, signals };
  } catch (error) {
    console.error("Earthquake feed failed", error);
    return { layer: "quake", ok: false, signals: [] };
  }
}

async function naturalEvents(): Promise<Feed> {
  try {
    const data = await getJson<NaturalResponse>(
      "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=100",
    );
    const signals = data.events.flatMap((event) => {
      // The last point is the most recent position; polygons are skipped.
      const point = event.geometry.findLast((shape) => shape.type === "Point");
      if (!point) return [];
      const [lon, lat] = point.coordinates as number[];
      return [
        {
          id: event.id,
          layer: "natural" as const,
          title: event.title,
          detail: event.categories[0]?.title ?? "Natural event",
          time: point.date,
          lon,
          lat,
          url: event.link,
        },
      ];
    });
    return { layer: "natural", ok: true, signals };
  } catch (error) {
    console.error("Natural event feed failed", error);
    return { layer: "natural", ok: false, signals: [] };
  }
}

export function loadFeeds() {
  return Promise.all([quakes(), naturalEvents()]);
}
