// These catalog images have a longest edge of 625px or less.
const smallCollaborationImages = new Set([
    "razer-kraken-kitty-v2-bt-hello-kitty-and-friends-edition.webp",
    "razer-ornata-v3-tenkeyless-hello-kitty-and-friends-edition.webp",
    "razer-enki-x-hello-kitty-and-friends-edition.webp",
    "razer-kraken-kitty-v2-bt-kuromi-edition.webp",
    "razer-ornata-v3-tenkeyless-kuromi-edition.webp",
    "razer-leviathan-v2-x-kuromi-edition.webp",
    "razer-deathadder-essential-goliathus-bundle-kuromi-edition.webp",
    "razer-enki-x-kuromi-edition.webp",
    "razer-x-joola-perseus-pro-iv-16mm-pickleball-paddle.webp",
    "razer-kraken-kitty-v2-pok-mon-gengar-edition.webp",
    "razer-kraken-kitty-v2-pok-mon-gengar-edition-2.webp",
    "razer-kraken-kitty-v2-pok-mon-gengar-edition-3.webp",
    "dolce-gabbana-x-razer-enki-pro.webp",
    "dolce-gabbana-x-razer-barracuda.webp",
].map((filename) => `/images/products/catalog/collab/${filename}`));

export function canUseProductDetailImage(src: string) {
    // Catalog cards are 300–500px thumbnails. Detail gallery exports are 1250px.
    return !!src && !src.startsWith("/images/products/catalog/card-") && !smallCollaborationImages.has(src);
}
