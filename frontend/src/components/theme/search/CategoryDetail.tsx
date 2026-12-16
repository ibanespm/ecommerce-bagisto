import { FC } from "react";
import type { FunctionComponent } from "react";
import clsx from "clsx";
import Breadcrumb from "@components/common/Breadcrumb";

interface TextProps {
  html: string;
  className?: string;
}

export const CategoryDetail: FC<{
  categoryItem: {
    description: string;
    name: string;
  };
}> = ({ categoryItem }) => {
  if (!categoryItem) return null;

  // El título y el conteo ahora los muestra FilterShell; aquí solo queda la ruta de navegación.
  return (
    <div className="mx-auto mt-4 w-full max-w-screen-2xl px-4 xss:px-6 md:mt-6">
      <Breadcrumb items={[{ label: "Inicio", href: "/" }, { label: categoryItem.name }]} />
    </div>
  );
};


const Prose: FunctionComponent<TextProps> = ({ html, className }) => {
  return (
    <div
      dangerouslySetInnerHTML={{ __html: html as string }}
      className={clsx(
        "prose prose-h1:text-2xl",
        className
      )}

    />
  );
};
export default Prose;