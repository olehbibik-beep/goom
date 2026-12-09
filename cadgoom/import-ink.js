export function isChromatic(red, green, blue) {
    return Math.max(red, green, blue) - Math.min(red, green, blue) >= 28;
}

export function isColorInk(ink) {
    if (!ink) return false;
    return isChromatic(parseInt(ink.slice(1, 3), 16), parseInt(ink.slice(3, 5), 16), parseInt(ink.slice(5, 7), 16));
}
