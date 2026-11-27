import { NextRequest, NextResponse } from "next/server";
import { SodexoCourse, SodexoDailyMenus } from "@/app/types/sodexo";
import { dateNumToIso, upcomingDateNums } from "@/app/lib/menu";

// Sodexo's weekly feed stops at Sunday, so on a Friday it has one useful day left.
// The daily feed works for any date, so we ask it for each of the coming days instead.
const DAYS_AHEAD = 10;

async function fetchDay(restaurantId: string, date: number): Promise<SodexoCourse[]> {
  const response = await fetch(
    `https://www.sodexo.fi/en/ruokalistat/output/daily_json/${restaurantId}/${dateNumToIso(date)}`,
    {
      next: { revalidate: 3600 }, // Cache for 1 hour
    }
  );

  if (!response.ok) {
    throw new Error(`Sodexo API returned ${response.status}`);
  }

  // `courses` is an object keyed by position, or an empty array on days without a menu
  const data: { courses?: Record<string, SodexoCourse> | SodexoCourse[] } = await response.json();
  return data.courses ? Object.values(data.courses) : [];
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;

  if (!restaurantId || !/^\d+$/.test(restaurantId)) {
    return NextResponse.json(
      { error: "Restaurant ID is required" },
      { status: 400 }
    );
  }

  const dates = upcomingDateNums(DAYS_AHEAD);
  const results = await Promise.allSettled(dates.map((date) => fetchDay(restaurantId, date)));

  // A single failed day shouldn't hide the rest; only fail if nothing came back
  if (results.every((result) => result.status === "rejected")) {
    console.error("Error fetching menu:", (results[0] as PromiseRejectedResult).reason);
    return NextResponse.json(
      { error: "Failed to fetch menu data" },
      { status: 500 }
    );
  }

  const body: SodexoDailyMenus = {
    days: dates
      .map((date, i) => {
        const result = results[i];
        return { date, courses: result.status === "fulfilled" ? result.value : [] };
      })
      .filter((day) => day.courses.length > 0),
  };

  return NextResponse.json(body);
}
