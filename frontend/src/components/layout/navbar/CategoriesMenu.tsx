import CategoriesDropdown from "./CategoriesDropdown";
import { GET_TREE_CATEGORIES } from "@/graphql";
import MobileMenu from "./MobileMenu";
import { cachedGraphQLRequest } from "@/lib/cached-graphql";
import { CategoryNode, TreeCategoriesResponse } from "@/types/theme/category-tree";

export async function CategoriesMenu({ type }: { type?: "mobile" | "desktop" }) {
   const data = await cachedGraphQLRequest<TreeCategoriesResponse>(
    "category",
    GET_TREE_CATEGORIES,
    { parentId: 1 }
  );


  const categories = data?.treeCategories || [];

  const filteredCategories = categories
    .filter((cat: CategoryNode) => cat.id !== "1")
    .map((cat: CategoryNode) => {
      const translation = cat.translation;
      return {
        id: cat.id,
        name: translation?.name || "",
        slug: translation?.slug || "",
      };
    })
    .filter((item) => item.name && item.slug);

  const menuData = [
    { id: "all", name: "Todo", slug: "" },
    ...filteredCategories.slice(0, 6),
  ];


  return (
    <>
      {(type === "mobile" || !type) && <MobileMenu menu={menuData} />}
      {(type === "desktop" || !type) && <CategoriesDropdown items={filteredCategories} />}
    </>
  );
}