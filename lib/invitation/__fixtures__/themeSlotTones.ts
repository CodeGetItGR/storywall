import type { SlotTones, ThemeSlot } from '@/lib/invitation/render';

// The nine Save my date themes on staging (copied 2026-12-23): their colours, how light each of their backgrounds is
// (its desktop and its phone picture together, as the backend measures them), and the colours they write in on each.
export type MeasuredTheme = {
    name: string;
    colors: { primary: string; secondary: string; text: string };
    slotTones: SlotTones;
    written: Record<ThemeSlot, string[]>;
};

export const MEASURED_THEMES: MeasuredTheme[] = [
    {
        name: 'Safari',
        colors: { primary: '#c2a870', secondary: '#ebebeb', text: '#9f803c' },
        slotTones: {
            top: { mean: 0.821, dark: 0.7, light: 0.923 },
            content: { mean: 0.751, dark: 0.653, light: 0.84 },
            extra: { mean: 0.868, dark: 0.768, light: 0.953 },
        },
        written: { top: ['#9f803c'], content: ['#9f803c'], extra: ['#9f803c'] },
    },
    {
        name: 'White Roses',
        colors: { primary: '#b8dfd3', secondary: '#FFFFFF', text: '#6F5B30' },
        slotTones: {
            top: { mean: 0.851, dark: 0.813, light: 0.874 },
            content: { mean: 0.1, dark: 0.088, light: 0.115 },
            extra: { mean: 0.574, dark: 0.551, light: 0.604 },
        },
        written: { top: ['#6F5B30', '#FFFFFF'], content: ['#FFFFFF'], extra: [] },
    },
    {
        name: 'Γάμος 001',
        colors: { primary: '#b89c75', secondary: '#efe7ec', text: '#92763a' },
        slotTones: {
            top: { mean: 0.849, dark: 0.811, light: 0.873 },
            content: { mean: 0.711, dark: 0.694, light: 0.732 },
            extra: { mean: 0.099, dark: 0.088, light: 0.116 },
        },
        written: { top: ['#d6c36f', '#92763a'], content: ['#92763a'], extra: ['#d7c5ad', '#e3e3e3'] },
    },
    {
        name: 'Γάμος 002',
        colors: { primary: '#be92c3', secondary: '#f8f3e8', text: '#703c77' },
        slotTones: {
            top: { mean: 0.602, dark: 0.403, light: 0.658 },
            content: { mean: 0.687, dark: 0.521, light: 0.779 },
            extra: null,
        },
        written: { top: ['#703c77'], content: ['#703c77'], extra: [] },
    },
    {
        name: 'Γάμος 003',
        colors: { primary: '#b89861', secondary: '#f8f3e8', text: '#9d6f2f' },
        slotTones: {
            top: { mean: 0.863, dark: 0.757, light: 0.926 },
            content: { mean: 0.623, dark: 0.544, light: 0.736 },
            extra: { mean: 0.221, dark: 0.157, light: 0.362 },
        },
        written: { top: ['#9d6f2f'], content: ['#9d6f2f'], extra: ['#ffffff'] },
    },
    {
        name: 'Γάμος 004',
        colors: { primary: '#a6845e', secondary: '#f8f3e8', text: '#9a6a28' },
        slotTones: {
            top: { mean: 0.056, dark: 0.04, light: 0.115 },
            content: { mean: 0.661, dark: 0.539, light: 0.712 },
            extra: { mean: 0.87, dark: 0.741, light: 0.93 },
        },
        written: { top: ['#d7c5ad'], content: ['#9a6a28'], extra: ['#9a6a28'] },
    },
    {
        name: 'Γάμος 005',
        colors: { primary: '#a6845e', secondary: '#f8f3e8', text: '#6b6333' },
        slotTones: {
            top: { mean: 0.775, dark: 0.709, light: 0.867 },
            content: { mean: 0.126, dark: 0.11, light: 0.15 },
            extra: { mean: 0.434, dark: 0.405, light: 0.466 },
        },
        written: { top: ['#6b6333'], content: ['#6b6333', '#fdf6e3'], extra: ['#6b6333'] },
    },
    {
        name: 'Κύκνος',
        colors: { primary: '#f09d9d', secondary: '#ffffff', text: '#db667e' },
        slotTones: {
            top: { mean: 0.725, dark: 0.669, light: 0.768 },
            content: { mean: 0.911, dark: 0.796, light: 1 },
            extra: { mean: 0.875, dark: 0.775, light: 0.985 },
        },
        written: { top: ['#db667e'], content: ['#db667e'], extra: ['#db667e'] },
    },
    {
        name: 'Πριγίπισσα',
        colors: { primary: '#f09d9d', secondary: '#ffffff', text: '#db667e' },
        slotTones: {
            top: null,
            content: null,
            extra: null,
        },
        written: { top: ['#db667e'], content: ['#db667e'], extra: ['#db667e'] },
    },
];
