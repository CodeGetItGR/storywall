'use client';

import { useId } from 'react';

import { svgFontFamily } from '@/lib/printDesigns/fonts';
import { toSvgPath } from '@/lib/printDesigns/geometry';
import { bleedRect, type PrintSizeSpec, safeRect } from '@/lib/printDesigns/printSpecs';
import type { DrawOp } from '@/lib/printDesigns/render/drawList';

type Props = {
    ops: readonly DrawOp[];
    spec: PrintSizeSpec;
    // Preview urls by photo key. The preview copies are already upright, so orientation is not applied here.
    photoUrls: Readonly<Record<string, string>>;
    // The design's name (spec §11: the preview's alt text).
    label: string;
    // The editor shows the bleed, the safe line and the roll-up foot; thumbnails don't.
    showGuides?: boolean;
    className?: string;
};

const matrix = (m: readonly number[]) => `matrix(${m.join(' ')})`;

export function PrintCanvasSvg({ ops, spec, photoUrls, label, showGuides = false, className }: Props) {
    const uid = useId();
    const bleed = bleedRect(spec);
    const safe = safeRect(spec);
    return (
        <svg viewBox={`${bleed.x} ${bleed.y} ${bleed.w} ${bleed.h}`} role="img" aria-label={label} className={className}>
            {/* Design */}
            <g aria-hidden="true">
                {ops.map((op, i) => {
                    if (op.kind === 'path') {
                        return (
                            <path
                                key={i}
                                transform={matrix(op.m)}
                                d={op.d}
                                fill={op.fill ?? 'none'}
                                stroke={op.stroke ?? 'none'}
                                strokeWidth={op.stroke ? op.strokeWidth : undefined}
                                strokeLinejoin={op.lineJoin}
                                opacity={op.opacity < 1 ? op.opacity : undefined}
                            />
                        );
                    }
                    if (op.kind === 'text') {
                        return (
                            <g key={i} transform={matrix(op.m)}>
                                {op.lines.map((line, j) => (
                                    <text
                                        key={j}
                                        x={line.x}
                                        y={line.baseline}
                                        fontFamily={svgFontFamily(op.font, op.weight)}
                                        fontSize={op.emMm}
                                        fill={op.color}
                                        xmlSpace="preserve"
                                    >
                                        {line.text}
                                    </text>
                                ))}
                            </g>
                        );
                    }
                    const href = photoUrls[op.photo];
                    if (!href) return null;
                    const clipId = `${uid}-clip-${i}`;
                    return (
                        <g key={i} transform={matrix(op.m)}>
                            <clipPath id={clipId}>
                                <path d={toSvgPath(op.clip)} />
                            </clipPath>
                            <image
                                href={href}
                                x={op.box.x}
                                y={op.box.y}
                                width={op.box.w}
                                height={op.box.h}
                                preserveAspectRatio="none"
                                clipPath={`url(#${clipId})`}
                            />
                        </g>
                    );
                })}
            </g>
            {/* Guides */}
            {showGuides && (
                <g aria-hidden="true" pointerEvents="none">
                    <path
                        data-guide="bleed"
                        d={`M${bleed.x} ${bleed.y}h${bleed.w}v${bleed.h}h${-bleed.w}Z M0 0v${spec.height}h${spec.width}v${-spec.height}Z`}
                        fill="#ffffff"
                        fillOpacity={0.55}
                        fillRule="evenodd"
                    />
                    <rect
                        data-guide="safe"
                        x={safe.x}
                        y={safe.y}
                        width={safe.w}
                        height={safe.h}
                        fill="none"
                        stroke="#e11d48"
                        strokeWidth={Math.max(spec.width, spec.height) / 600}
                        strokeDasharray={`${spec.width / 100} ${spec.width / 150}`}
                    />
                    {spec.foot > 0 && (
                        <rect
                            data-guide="foot"
                            x={0}
                            y={spec.height - spec.foot}
                            width={spec.width}
                            height={spec.foot}
                            fill="#64748b"
                            fillOpacity={0.25}
                        />
                    )}
                </g>
            )}
        </svg>
    );
}
