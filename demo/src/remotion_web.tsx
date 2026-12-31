/* Khi xuất trong trình duyệt, OffthreadVideo (cần máy chủ Remotion) được thay bằng Video của @remotion/media. */
import React from "react";
import { Video } from "@remotion/media";
export * from "remotion";
export const OffthreadVideo: React.FC<any> = ({ src, style, transparent: _t, muted: _m, ...o }) => { const { objectFit, ...s } = style ?? {}; return <Video src={src} muted objectFit={objectFit ?? "cover"} style={s} disallowFallbackToOffthreadVideo {...o} />; };
