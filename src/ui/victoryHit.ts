export async function victoryPng(lines: string[], title: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("canvas");
  g.fillStyle = "#0A0D12";
  g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = "#C8A25A";
  g.lineWidth = 6;
  g.strokeRect(40, 40, 1000, 1270);
  g.fillStyle = "#EFE7D6";
  g.font = "42px serif";
  g.fillText("KUROSHIO", 90, 140);
  g.font = "84px serif";
  g.fillText("HIT, STAY", 90, 240);
  g.fillStyle = "#C8A25A";
  g.font = "32px sans-serif";
  g.fillText(title, 90, 310);
  lines.forEach((line, i) => {
    g.fillStyle = i === 0 ? "#C8A25A" : "#EFE7D6";
    g.font = "36px sans-serif";
    g.fillText(line, 90, 420 + i * 70);
  });
  g.fillStyle = "#B91C30";
  g.fillRect(90, 1120, 160, 8);
  g.fillStyle = "#EFE7D6";
  g.font = "26px sans-serif";
  g.fillText("Created by @SoDLire", 90, 1180);
  g.fillText("Built with Grok", 90, 1224);
  return await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("png"))), "image/png"));
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
