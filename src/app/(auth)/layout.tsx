export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#007A4D] via-[#005c3a] to-[#003d26] px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-white">
          EKU Connect
        </h1>
        <p className="mt-2 text-sm text-white/70">
          ANC Ekurhuleni Voter Mobilization
        </p>
      </div>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
