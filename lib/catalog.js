export const CATALOG = {
    eggs: [
        { id: 'egg_normal', variant: 'normal', name: 'Neutral Chao Egg', price: 60, color: '#60D8FF', desc: 'Classic SA2 teal-tipped Chao' },
        { id: 'egg_sky',    variant: 'sky',    name: 'Sky Blue Egg',     price: 110, color: '#38BDF8', desc: 'Bright azure sky-loving Chao' },
        { id: 'egg_ruby',   variant: 'ruby',   name: 'Ruby Berry Egg',   price: 130, color: '#FB7185', desc: 'Warm rosy energetic Chao' },
        { id: 'egg_gold',   variant: 'gold',   name: 'Shiny Gold Egg',   price: 220, color: '#FACC15', desc: 'Rare shimmering golden Chao' }
    ],
    fruits: [
        { id: 'fruit_garden', name: 'Garden Fruit', price: 15, color: '#4ADE80', stat: 'stamina', gain: 6, hunger: 30, happiness: 10, desc: '+6 Stamina & +30 Fullness' },
        { id: 'fruit_swim',   name: 'Aqua Berry',   price: 25, color: '#38BDF8', stat: 'swim',    gain: 5, hunger: 25, happiness: 8,  desc: '+5 Swim level' },
        { id: 'fruit_fly',    name: 'Sky Peach',    price: 25, color: '#C084FC', stat: 'fly',     gain: 5, hunger: 25, happiness: 8,  desc: '+5 Fly level' },
        { id: 'fruit_run',    name: 'Speed Nut',    price: 25, color: '#22C55E', stat: 'run',     gain: 5, hunger: 25, happiness: 8,  desc: '+5 Run level' },
        { id: 'fruit_power',  name: 'Power Melon',  price: 25, color: '#F97316', stat: 'power',   gain: 5, hunger: 25, happiness: 8,  desc: '+5 Power level' },
        { id: 'fruit_hero',   name: 'Hero Fruit',   price: 40, color: '#FEF08A', stat: 'hero',    gain: 20, hunger: 25, happiness: 14, desc: 'Shifts Chao toward Hero' },
        { id: 'fruit_dark',   name: 'Dark Fruit',   price: 40, color: '#A855F7', stat: 'dark',    gain: -20, hunger: 25, happiness: 10, desc: 'Shifts Chao toward Dark' }
    ],
    hats: [
        { id: 'hat_shell', name: 'Eggshell Hat', price: 45,  color: '#F8FAFC', desc: 'Classic SA2 cracked eggshell' },
        { id: 'hat_cap',   name: 'Speed Cap',    price: 75,  color: '#EF4444', desc: 'Sporty red visor cap' },
        { id: 'hat_halo',  name: 'Angel Halo',   price: 120, color: '#FDE047', desc: 'Glowing golden ring halo' },
        { id: 'hat_crown', name: 'Royal Crown',  price: 160, color: '#F59E0B', desc: 'Sparkling Chao Champion crown' }
    ]
};

export function findCatalogItem(itemId) {
    for (const group of ['eggs', 'fruits', 'hats']) {
        const found = CATALOG[group].find((item) => item.id === itemId);
        if (found) return { ...found, category: group };
    }
    return null;
}
