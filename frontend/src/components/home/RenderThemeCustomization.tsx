import { FC, Suspense } from "react";
import { safeParse } from "@utils/helper";
import { CategoryCarouselOptions, ImageCarouselOptions, ProductCarouselOptions, ThemeCustomizationResponse } from "@/types/theme/theme-customization";
import ImageCarousel from "./ImageCarousel";
import StaticContent from "./StaticContent";
import ProductCarousel from "./ProductCarousel";
import CategoryCarousel from "./CategoryCarousel";
import { MobileSearchBar } from "@components/layout/navbar/MobileSearch";
import { CategoryCarouselSkeleton } from "@components/common/skeleton/CategoryCarouselSkeleton";
import { ThemeSkeleton } from "@components/common/skeleton/ThemeSkeleton";
import { ThreeItemGridSkeleton } from "@components/theme/ui/grid/ThreeItemsSkeleton";
import HomeFilters from "@components/theme/filters/HomeFilters";
import FeaturedProducts from "@components/theme/filters/FeaturedProducts";

type ImageCarouselComponentOptions = {
  images: {
    image: string;
    link: string;
    title?: string;
  }[];
};

interface RenderThemeCustomizationProps {
    themeCustomizations: ThemeCustomizationResponse['themeCustomizations'];
}

const RenderThemeCustomization: FC<RenderThemeCustomizationProps> = ({ themeCustomizations }) => {
    if (!themeCustomizations?.edges?.length) return null;

    let productCarouselIndex = 0;

    const sortedEdges = [...themeCustomizations.edges]
        // El admin puede desactivar bloques: no se muestran en la tienda
        .filter(({ node }) => String(node.status) !== "0" && String(node.status) !== "false")
        .sort((a, b) =>
        (a.node.sortOrder || 0) - (b.node.sortOrder || 0)
    );

    const renderBlock = ({ node }: (typeof sortedEdges)[number]) => {
        const translation = node.translations.edges.find(e => e.node.locale === 'es') || node.translations.edges.find(e => e.node.locale === 'en') || node.translations.edges[0];
        if (!translation) return null;

        const options =
          safeParse<ImageCarouselOptions>(
            translation.node.options
          ) || ({} as ImageCarouselOptions);

        switch (node.type) {
            case "static_content":
                return <StaticContent key={node.id} options={options as unknown as { html: string; css: string }} />;
            case "image_carousel":
                return <ImageCarousel key={node.id} options={options as ImageCarouselComponentOptions} />;
            case "product_carousel": {
                productCarouselIndex++;
                const opts = options as ProductCarouselOptions;
                const limit = opts?.filters?.limit ? parseInt(String(opts.filters.limit), 10) : null;
                const itemCount = limit || (productCarouselIndex === 1 ? 3 : 4);
                const fallback = node.sortOrder === 2 ? <ThreeItemGridSkeleton /> : <ThemeSkeleton />;
                return (
                    <Suspense key={node.id} fallback={fallback}>
                        <ProductCarousel key={node.id} options={{ ...options, title: node.name } as ProductCarouselOptions} itemCount={itemCount} sortOrder={node?.sortOrder} />
                    </Suspense>
                );
            }
            case "category_carousel":
                return (
                    <Suspense key={node.id} fallback={<CategoryCarouselSkeleton />}>
                        <CategoryCarousel options={options as CategoryCarouselOptions} />
                    </Suspense>
                );
            default:
                return null;
        }
    };

    // Arriba, a todo el ancho: banners + productos destacados.
    // Debajo: filtros a la izquierda (fijos al hacer scroll) y el resto de bloques a la derecha.
    const heroEdges = sortedEdges.filter(({ node }) => node.type === "image_carousel");
    const restEdges = sortedEdges.filter(({ node }) => node.type !== "image_carousel");

    return (
        <>
            <MobileSearchBar />
            <section className="mx-auto w-full max-w-screen-2xl px-4 pb-4 xss:px-6">
                {heroEdges.length > 0 && (
                    <div className="mt-4 gap-5 lg:mt-6 lg:grid lg:items-start" style={{ gridTemplateColumns: "minmax(0,1fr) 300px" }}>
                        <div className="min-w-0 space-y-4">{heroEdges.map(renderBlock)}</div>
                        <div className="hidden lg:block">
                            <Suspense fallback={null}>
                                <FeaturedProducts visible={4} />
                            </Suspense>
                        </div>
                    </div>
                )}

                <div className="lg:grid lg:items-start lg:gap-8" style={{ gridTemplateColumns: "270px minmax(0,1fr)" }}>
                    <aside
                        className="hidden lg:block"
                        style={{ position: "sticky", top: 190, marginTop: 40, maxHeight: "calc(100vh - 205px)", overflowY: "auto" }}
                    >
                        <Suspense fallback={null}>
                            <HomeFilters />
                        </Suspense>
                    </aside>
                    <div className="min-w-0">{restEdges.map(renderBlock)}</div>
                </div>
            </section>
        </>
    );
};

export default RenderThemeCustomization;
