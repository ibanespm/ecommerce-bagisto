interface LogoIconProps {
  className?: string;
}

export default function LogoIcon({ className }: LogoIconProps) {
  return (
    <div className={className}>
      {/* SVG liviano (~11 KB), no requiere optimización de next/image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/image/sumaq-logo.svg"
        alt="Sumaq Import Mayoristas"
        width={190}
        height={45}
        className="h-10 w-auto"
      />
    </div>
  );
}
