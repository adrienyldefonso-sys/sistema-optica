import { ImageResponse } from "next/og";

export const alt = "Óptica Ares Vision";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Imagen() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 90,
        background: "#0f4c5c",
        color: "white",
      }}
    >
      <div style={{ fontSize: 104, fontWeight: 700 }}>Óptica Ares Vision</div>
      <div style={{ fontSize: 44, marginTop: 24 }}>Medida de la vista, lunas y monturas</div>
    </div>,
    size,
  );
}
