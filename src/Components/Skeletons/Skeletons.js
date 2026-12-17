import React from "react";
import Skeleton from "@mui/material/Skeleton";

// Shared loading skeletons used across the app instead of "Loading..." text.

// Table rows: one bar per column, a few rows.
export const TableSkeleton = ({ columns = 5, rows = 6 }) => (
  <div style={{ width: "100%", background: "#fff" }} aria-busy="true" aria-label="Loading">
    {Array.from({ length: rows }).map((_, r) => (
      <div
        key={r}
        style={{
          display: "flex",
          gap: 16,
          alignItems: "center",
          padding: "14px 16px",
          borderBottom: "1px solid #F0F0F0",
        }}
      >
        {Array.from({ length: Math.max(columns, 1) }).map((__, c) => (
          <Skeleton
            key={c}
            variant="rounded"
            height={14}
            sx={{ flex: c === 0 ? 1.4 : 1, bgcolor: "#EDF1F4" }}
          />
        ))}
      </div>
    ))}
  </div>
);

// Generic block: a title bar and some text lines.
export const BlockSkeleton = ({ lines = 3, title = true, height }) => (
  <div style={{ padding: "12px 4px" }} aria-busy="true" aria-label="Loading">
    {title && <Skeleton variant="rounded" width="35%" height={20} sx={{ mb: 1.5, bgcolor: "#EDF1F4" }} />}
    {height ? (
      <Skeleton variant="rounded" height={height} sx={{ bgcolor: "#EDF1F4" }} />
    ) : (
      Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          variant="rounded"
          height={14}
          width={i === lines - 1 ? "60%" : "100%"}
          sx={{ mb: 1, bgcolor: "#EDF1F4" }}
        />
      ))
    )}
  </div>
);

// Monitoring gauge card placeholder.
export const GaugeCardSkeleton = ({ large = false }) => (
  <div style={{ padding: 12 }} aria-busy="true" aria-label="Loading">
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
      <Skeleton variant="rounded" width="45%" height={18} sx={{ bgcolor: "#DCEFF7" }} />
      <Skeleton variant="rounded" width="15%" height={18} sx={{ bgcolor: "#DCEFF7" }} />
    </div>
    <Skeleton
      variant="rounded"
      sx={{
        mx: "auto",
        bgcolor: "#DCEFF7",
        borderRadius: "999px 999px 0 0",
        width: large ? "min(300px, 90%)" : "min(120px, 80%)",
        height: "auto",
        aspectRatio: "2 / 1",
        transform: "none",
      }}
    />
  </div>
);

// Inline text placeholder (e.g. a heading that is still loading).
export const TextSkeleton = ({ width = 120, height = 18 }) => (
  <Skeleton variant="rounded" width={width} height={height} sx={{ display: "inline-block", bgcolor: "#EDF1F4" }} />
);

// Whole-page placeholder shown while a page's code or the session is loading
// (replaces the small spinner that used to sit under the navbar).
export const PageSkeleton = () => (
  <div className="container-fluid px-3 py-3" aria-busy="true" aria-label="Loading">
    <Skeleton variant="rounded" width={220} height={26} sx={{ mb: 2, bgcolor: "#EDF1F4" }} />
    <div style={{ background: "#fff", borderRadius: 12, padding: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>
        <Skeleton variant="rounded" width={260} height={36} sx={{ bgcolor: "#EDF1F4" }} />
        <Skeleton variant="rounded" width={140} height={36} sx={{ bgcolor: "#EDF1F4" }} />
      </div>
      <TableSkeleton columns={6} rows={8} />
    </div>
  </div>
);

// Chat log placeholder: alternating incoming (left) / outgoing (right) messages.
export const ChatSkeleton = ({ messages = 4 }) => (
  <div style={{ padding: "16px 0", paddingBottom: 80 }} aria-busy="true" aria-label="Loading">
    {Array.from({ length: messages }).map((_, i) => {
      const mine = i % 2 === 1;
      return (
        <div
          key={i}
          style={{ display: "flex", flexDirection: "column", alignItems: mine ? "flex-end" : "flex-start", marginBottom: 20 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexDirection: mine ? "row-reverse" : "row", margin: 2 }}>
            <Skeleton variant="circular" width={35} height={35} sx={{ bgcolor: "#EDF1F4" }} />
            <Skeleton variant="rounded" width={160} height={14} sx={{ bgcolor: "#EDF1F4" }} />
          </div>
          <Skeleton
            variant="rounded"
            height={i % 3 === 0 ? 64 : 44}
            sx={{
              width: `${[55, 40, 48, 35][i % 4]}%`,
              mx: "35px",
              mt: 0.5,
              borderRadius: "8px",
              bgcolor: mine ? "#E3EFE4" : "#F7F4E6",
            }}
          />
        </div>
      );
    })}
  </div>
);
