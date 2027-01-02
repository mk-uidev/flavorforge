import MenuApp from "@/components/MenuApp";
import { getMenu } from "@/lib/menuData";

// The menu is cached for a minute; saving in the admin refreshes it straight away (revalidatePath("/")).
export const revalidate = 60;

export default async function Home() {
  return <MenuApp menu={await getMenu()} />;
}
