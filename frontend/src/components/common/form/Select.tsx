import clsx from "clsx";
import { forwardRef } from "react";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  name: string;
  options: string[];
  errorMsg?: string;
  placeholder?: string;
}

/** Lista desplegable con el mismo aspecto que InputText. */
const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, name, options, errorMsg, placeholder = "Selecciona", className, ...rest }, ref) => (
    <div className={clsx("mb-2.5 max-w-full", className)}>
      <label className="mb-2 block px-1 font-outfit text-sm font-medium text-black dark:text-white" htmlFor={name}>
        {label} <span className="text-red-500">*</span>
      </label>
      <div className="relative">
        <select
          ref={ref}
          id={name}
          name={name}
          aria-invalid={Boolean(errorMsg)}
          className={clsx(
            "h-[42px] w-full !rounded-[0.62rem] border bg-transparent px-3 text-base text-black focus:outline-none focus:ring-2 focus:ring-primary dark:bg-neutral-900 dark:text-white",
            errorMsg ? "border-red-500" : "border-border dark:border-neutral-800",
          )}
          {...rest}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        {errorMsg && <p className="absolute -bottom-6 text-xs text-red-500 sm:text-sm">{errorMsg}</p>}
      </div>
    </div>
  ),
);

Select.displayName = "Select";

export default Select;
