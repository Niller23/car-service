// GET /api/cars — список авто поточного користувача
import { apiUser, ok, publicCar } from "@/lib/api";
import { getUserCars } from "@/lib/data";

export async function GET() {
  const { user, response } = await apiUser();
  if (!user) return response;
  const cars = await getUserCars(user.id);
  return ok(cars.map(publicCar));
}
