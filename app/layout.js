import "./globals.css";

export const metadata = {
  title: "Simulado de Pintura Industrial 🎨",
  description:
    "Simulados de pintura industrial com correção imediata. Criado por Pedro Henrique.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
