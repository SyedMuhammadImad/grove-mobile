export type TreeShape = 'broadleaf' | 'columnar' | 'conifer' | 'flowering' | 'fruit' | 'palm' | 'weeping' | 'bottle' | 'cactus' | 'bamboo' | 'fern' | 'crystal' | 'cloud' | 'coral' | 'arch';
export type TreeDesign = { shape: TreeShape; seed: number; accent: string };
// Original stylized collectibles. Shared silhouettes have deterministic individual geometry.
export const EXTRA_CATALOG = {
  "elm": {
    "name": "English elm",
    "note": "Steady roots, a little more shade.",
    "cost": 25,
    "leaf": "#477B54",
    "light": "#86A969",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 1,
      "accent": "#D4B778"
    }
  },
  "ash": {
    "name": "Common ash",
    "note": "Steady roots, a little more shade.",
    "cost": 50,
    "leaf": "#5C8061",
    "light": "#A1B47D",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 2,
      "accent": "#C8B48B"
    }
  },
  "beech": {
    "name": "Copper beech",
    "note": "Steady roots, a little more shade.",
    "cost": 75,
    "leaf": "#8C624F",
    "light": "#BD926E",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 3,
      "accent": "#E0BC84"
    }
  },
  "linden": {
    "name": "Silver linden",
    "note": "Steady roots, a little more shade.",
    "cost": 100,
    "leaf": "#628B70",
    "light": "#B6C994",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 4,
      "accent": "#CFD9AD"
    }
  },
  "sycamore": {
    "name": "Sycamore",
    "note": "Steady roots, a little more shade.",
    "cost": 125,
    "leaf": "#477B54",
    "light": "#86A969",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 5,
      "accent": "#D4B778"
    }
  },
  "walnut": {
    "name": "Black walnut",
    "note": "Steady roots, a little more shade.",
    "cost": 150,
    "leaf": "#5C8061",
    "light": "#A1B47D",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 6,
      "accent": "#C8B48B"
    }
  },
  "chestnut": {
    "name": "Sweet chestnut",
    "note": "Steady roots, a little more shade.",
    "cost": 175,
    "leaf": "#8C624F",
    "light": "#BD926E",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 7,
      "accent": "#E0BC84"
    }
  },
  "hazel": {
    "name": "Hazel",
    "note": "Steady roots, a little more shade.",
    "cost": 200,
    "leaf": "#628B70",
    "light": "#B6C994",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 8,
      "accent": "#CFD9AD"
    }
  },
  "hornbeam": {
    "name": "Hornbeam",
    "note": "Steady roots, a little more shade.",
    "cost": 225,
    "leaf": "#477B54",
    "light": "#86A969",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 9,
      "accent": "#D4B778"
    }
  },
  "alder": {
    "name": "River alder",
    "note": "Steady roots, a little more shade.",
    "cost": 250,
    "leaf": "#5C8061",
    "light": "#A1B47D",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 10,
      "accent": "#C8B48B"
    }
  },
  "aspen": {
    "name": "Quaking aspen",
    "note": "Steady roots, a little more shade.",
    "cost": 275,
    "leaf": "#8C624F",
    "light": "#BD926E",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 11,
      "accent": "#E0BC84"
    }
  },
  "poplar": {
    "name": "Lombardy poplar",
    "note": "Steady roots, a little more shade.",
    "cost": 300,
    "leaf": "#628B70",
    "light": "#B6C994",
    "family": "Woodland",
    "design": {
      "shape": "columnar",
      "seed": 12,
      "accent": "#CFD9AD"
    }
  },
  "plane": {
    "name": "London plane",
    "note": "Steady roots, a little more shade.",
    "cost": 325,
    "leaf": "#477B54",
    "light": "#86A969",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 13,
      "accent": "#D4B778"
    }
  },
  "corkoak": {
    "name": "Cork oak",
    "note": "Steady roots, a little more shade.",
    "cost": 350,
    "leaf": "#5C8061",
    "light": "#A1B47D",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 14,
      "accent": "#C8B48B"
    }
  },
  "olive": {
    "name": "Olive",
    "note": "Steady roots, a little more shade.",
    "cost": 375,
    "leaf": "#8C624F",
    "light": "#BD926E",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 15,
      "accent": "#E0BC84"
    }
  },
  "eucalyptus": {
    "name": "Eucalyptus",
    "note": "Steady roots, a little more shade.",
    "cost": 400,
    "leaf": "#628B70",
    "light": "#B6C994",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 16,
      "accent": "#CFD9AD"
    }
  },
  "ficus": {
    "name": "Banyan fig",
    "note": "Steady roots, a little more shade.",
    "cost": 25,
    "leaf": "#477B54",
    "light": "#86A969",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 17,
      "accent": "#D4B778"
    }
  },
  "camphor": {
    "name": "Camphor",
    "note": "Steady roots, a little more shade.",
    "cost": 50,
    "leaf": "#5C8061",
    "light": "#A1B47D",
    "family": "Woodland",
    "design": {
      "shape": "broadleaf",
      "seed": 18,
      "accent": "#C8B48B"
    }
  },
  "spruce": {
    "name": "Blue spruce",
    "note": "A quiet green that stays with you.",
    "cost": 75,
    "leaf": "#356658",
    "light": "#78A08B",
    "family": "Evergreen",
    "design": {
      "shape": "conifer",
      "seed": 19,
      "accent": "#B8C9B7"
    }
  },
  "fir": {
    "name": "Silver fir",
    "note": "A quiet green that stays with you.",
    "cost": 100,
    "leaf": "#427578",
    "light": "#9AB9AF",
    "family": "Evergreen",
    "design": {
      "shape": "conifer",
      "seed": 20,
      "accent": "#DEE4C9"
    }
  },
  "redwood": {
    "name": "Coastal redwood",
    "note": "A quiet green that stays with you.",
    "cost": 125,
    "leaf": "#55794D",
    "light": "#9CB679",
    "family": "Evergreen",
    "design": {
      "shape": "conifer",
      "seed": 21,
      "accent": "#CAB88B"
    }
  },
  "sequoia": {
    "name": "Giant sequoia",
    "note": "A quiet green that stays with you.",
    "cost": 150,
    "leaf": "#356658",
    "light": "#78A08B",
    "family": "Evergreen",
    "design": {
      "shape": "conifer",
      "seed": 22,
      "accent": "#B8C9B7"
    }
  },
  "cypress": {
    "name": "Mediterranean cypress",
    "note": "A quiet green that stays with you.",
    "cost": 175,
    "leaf": "#427578",
    "light": "#9AB9AF",
    "family": "Evergreen",
    "design": {
      "shape": "columnar",
      "seed": 23,
      "accent": "#DEE4C9"
    }
  },
  "juniper": {
    "name": "Juniper",
    "note": "A quiet green that stays with you.",
    "cost": 200,
    "leaf": "#55794D",
    "light": "#9CB679",
    "family": "Evergreen",
    "design": {
      "shape": "conifer",
      "seed": 24,
      "accent": "#CAB88B"
    }
  },
  "larch": {
    "name": "Golden larch",
    "note": "A quiet green that stays with you.",
    "cost": 225,
    "leaf": "#356658",
    "light": "#78A08B",
    "family": "Evergreen",
    "design": {
      "shape": "conifer",
      "seed": 25,
      "accent": "#B8C9B7"
    }
  },
  "hemlock": {
    "name": "Mountain hemlock",
    "note": "A quiet green that stays with you.",
    "cost": 250,
    "leaf": "#427578",
    "light": "#9AB9AF",
    "family": "Evergreen",
    "design": {
      "shape": "conifer",
      "seed": 26,
      "accent": "#DEE4C9"
    }
  },
  "douglasfir": {
    "name": "Douglas fir",
    "note": "A quiet green that stays with you.",
    "cost": 275,
    "leaf": "#55794D",
    "light": "#9CB679",
    "family": "Evergreen",
    "design": {
      "shape": "conifer",
      "seed": 27,
      "accent": "#CAB88B"
    }
  },
  "norfolk": {
    "name": "Norfolk pine",
    "note": "A quiet green that stays with you.",
    "cost": 300,
    "leaf": "#356658",
    "light": "#78A08B",
    "family": "Evergreen",
    "design": {
      "shape": "conifer",
      "seed": 28,
      "accent": "#B8C9B7"
    }
  },
  "araucaria": {
    "name": "Monkey puzzle",
    "note": "A quiet green that stays with you.",
    "cost": 325,
    "leaf": "#427578",
    "light": "#9AB9AF",
    "family": "Evergreen",
    "design": {
      "shape": "conifer",
      "seed": 29,
      "accent": "#DEE4C9"
    }
  },
  "kauri": {
    "name": "Kauri",
    "note": "A quiet green that stays with you.",
    "cost": 350,
    "leaf": "#55794D",
    "light": "#9CB679",
    "family": "Evergreen",
    "design": {
      "shape": "conifer",
      "seed": 30,
      "accent": "#CAB88B"
    }
  },
  "magnolia": {
    "name": "Magnolia",
    "note": "Give patient attention room to bloom.",
    "cost": 375,
    "leaf": "#BD8D47",
    "light": "#EAC97B",
    "family": "Blossom",
    "design": {
      "shape": "flowering",
      "seed": 31,
      "accent": "#F8EBC1"
    }
  },
  "dogwood": {
    "name": "Flowering dogwood",
    "note": "Give patient attention room to bloom.",
    "cost": 400,
    "leaf": "#8B78AD",
    "light": "#C4AFDB",
    "family": "Blossom",
    "design": {
      "shape": "flowering",
      "seed": 32,
      "accent": "#EDE2ED"
    }
  },
  "redbud": {
    "name": "Eastern redbud",
    "note": "Give patient attention room to bloom.",
    "cost": 25,
    "leaf": "#A9789E",
    "light": "#E7BFCE",
    "family": "Blossom",
    "design": {
      "shape": "flowering",
      "seed": 33,
      "accent": "#FFF0CF"
    }
  },
  "acacia": {
    "name": "Golden acacia",
    "note": "Give patient attention room to bloom.",
    "cost": 50,
    "leaf": "#C17F8D",
    "light": "#F1C4C3",
    "family": "Blossom",
    "design": {
      "shape": "flowering",
      "seed": 34,
      "accent": "#F9E9D0"
    }
  },
  "tabebuia": {
    "name": "Pink trumpet tree",
    "note": "Give patient attention room to bloom.",
    "cost": 75,
    "leaf": "#BD8D47",
    "light": "#EAC97B",
    "family": "Blossom",
    "design": {
      "shape": "flowering",
      "seed": 35,
      "accent": "#F8EBC1"
    }
  },
  "flamboyant": {
    "name": "Flame tree",
    "note": "Give patient attention room to bloom.",
    "cost": 100,
    "leaf": "#8B78AD",
    "light": "#C4AFDB",
    "family": "Blossom",
    "design": {
      "shape": "flowering",
      "seed": 36,
      "accent": "#EDE2ED"
    }
  },
  "silkfloss": {
    "name": "Silk floss tree",
    "note": "Give patient attention room to bloom.",
    "cost": 125,
    "leaf": "#A9789E",
    "light": "#E7BFCE",
    "family": "Blossom",
    "design": {
      "shape": "flowering",
      "seed": 37,
      "accent": "#FFF0CF"
    }
  },
  "silkacacia": {
    "name": "Silk acacia",
    "note": "Give patient attention room to bloom.",
    "cost": 150,
    "leaf": "#C17F8D",
    "light": "#F1C4C3",
    "family": "Blossom",
    "design": {
      "shape": "flowering",
      "seed": 38,
      "accent": "#F9E9D0"
    }
  },
  "frangipani": {
    "name": "Frangipani",
    "note": "Give patient attention room to bloom.",
    "cost": 175,
    "leaf": "#BD8D47",
    "light": "#EAC97B",
    "family": "Blossom",
    "design": {
      "shape": "flowering",
      "seed": 39,
      "accent": "#F8EBC1"
    }
  },
  "bauhinia": {
    "name": "Orchid tree",
    "note": "Give patient attention room to bloom.",
    "cost": 200,
    "leaf": "#8B78AD",
    "light": "#C4AFDB",
    "family": "Blossom",
    "design": {
      "shape": "flowering",
      "seed": 40,
      "accent": "#EDE2ED"
    }
  },
  "goldenshower": {
    "name": "Golden shower",
    "note": "Give patient attention room to bloom.",
    "cost": 225,
    "leaf": "#A9789E",
    "light": "#E7BFCE",
    "family": "Blossom",
    "design": {
      "shape": "flowering",
      "seed": 41,
      "accent": "#FFF0CF"
    }
  },
  "tuliptree": {
    "name": "Tulip tree",
    "note": "Give patient attention room to bloom.",
    "cost": 250,
    "leaf": "#C17F8D",
    "light": "#F1C4C3",
    "family": "Blossom",
    "design": {
      "shape": "flowering",
      "seed": 42,
      "accent": "#F9E9D0"
    }
  },
  "apple": {
    "name": "Apple",
    "note": "A little care, gathered day by day.",
    "cost": 275,
    "leaf": "#557D4C",
    "light": "#94B373",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 43,
      "accent": "#DC8962"
    }
  },
  "pear": {
    "name": "Pear",
    "note": "A little care, gathered day by day.",
    "cost": 300,
    "leaf": "#6D8A56",
    "light": "#B4C68A",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 44,
      "accent": "#E3BB57"
    }
  },
  "peach": {
    "name": "Peach",
    "note": "A little care, gathered day by day.",
    "cost": 325,
    "leaf": "#4C7D68",
    "light": "#9CB798",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 45,
      "accent": "#A85C72"
    }
  },
  "apricot": {
    "name": "Apricot",
    "note": "A little care, gathered day by day.",
    "cost": 350,
    "leaf": "#557D4C",
    "light": "#94B373",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 46,
      "accent": "#DC8962"
    }
  },
  "plum": {
    "name": "Plum",
    "note": "A little care, gathered day by day.",
    "cost": 375,
    "leaf": "#6D8A56",
    "light": "#B4C68A",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 47,
      "accent": "#E3BB57"
    }
  },
  "cherry": {
    "name": "Sweet cherry",
    "note": "A little care, gathered day by day.",
    "cost": 400,
    "leaf": "#4C7D68",
    "light": "#9CB798",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 48,
      "accent": "#A85C72"
    }
  },
  "orange": {
    "name": "Orange",
    "note": "A little care, gathered day by day.",
    "cost": 25,
    "leaf": "#557D4C",
    "light": "#94B373",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 49,
      "accent": "#DC8962"
    }
  },
  "lemon": {
    "name": "Lemon",
    "note": "A little care, gathered day by day.",
    "cost": 50,
    "leaf": "#6D8A56",
    "light": "#B4C68A",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 50,
      "accent": "#E3BB57"
    }
  },
  "lime": {
    "name": "Lime",
    "note": "A little care, gathered day by day.",
    "cost": 75,
    "leaf": "#4C7D68",
    "light": "#9CB798",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 51,
      "accent": "#A85C72"
    }
  },
  "grapefruit": {
    "name": "Grapefruit",
    "note": "A little care, gathered day by day.",
    "cost": 100,
    "leaf": "#557D4C",
    "light": "#94B373",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 52,
      "accent": "#DC8962"
    }
  },
  "mango": {
    "name": "Mango",
    "note": "A little care, gathered day by day.",
    "cost": 125,
    "leaf": "#6D8A56",
    "light": "#B4C68A",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 53,
      "accent": "#E3BB57"
    }
  },
  "avocado": {
    "name": "Avocado",
    "note": "A little care, gathered day by day.",
    "cost": 150,
    "leaf": "#4C7D68",
    "light": "#9CB798",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 54,
      "accent": "#A85C72"
    }
  },
  "pomegranate": {
    "name": "Pomegranate",
    "note": "A little care, gathered day by day.",
    "cost": 175,
    "leaf": "#557D4C",
    "light": "#94B373",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 55,
      "accent": "#DC8962"
    }
  },
  "persimmon": {
    "name": "Persimmon",
    "note": "A little care, gathered day by day.",
    "cost": 200,
    "leaf": "#6D8A56",
    "light": "#B4C68A",
    "family": "Orchard",
    "design": {
      "shape": "fruit",
      "seed": 56,
      "accent": "#E3BB57"
    }
  },
  "coconut": {
    "name": "Coconut palm",
    "note": "Make a little shade for your day.",
    "cost": 225,
    "leaf": "#3D8069",
    "light": "#89B895",
    "family": "Palm",
    "design": {
      "shape": "palm",
      "seed": 57,
      "accent": "#D4C18B"
    }
  },
  "datepalm": {
    "name": "Date palm",
    "note": "Make a little shade for your day.",
    "cost": 250,
    "leaf": "#507D5A",
    "light": "#9BB77F",
    "family": "Palm",
    "design": {
      "shape": "palm",
      "seed": 58,
      "accent": "#D4A66C"
    }
  },
  "fanpalm": {
    "name": "Fan palm",
    "note": "Make a little shade for your day.",
    "cost": 275,
    "leaf": "#3D8069",
    "light": "#89B895",
    "family": "Palm",
    "design": {
      "shape": "palm",
      "seed": 59,
      "accent": "#D4C18B"
    }
  },
  "royalpalm": {
    "name": "Royal palm",
    "note": "Make a little shade for your day.",
    "cost": 300,
    "leaf": "#507D5A",
    "light": "#9BB77F",
    "family": "Palm",
    "design": {
      "shape": "palm",
      "seed": 60,
      "accent": "#D4A66C"
    }
  },
  "arecapalm": {
    "name": "Areca palm",
    "note": "Make a little shade for your day.",
    "cost": 325,
    "leaf": "#3D8069",
    "light": "#89B895",
    "family": "Palm",
    "design": {
      "shape": "palm",
      "seed": 61,
      "accent": "#D4C18B"
    }
  },
  "foxtailpalm": {
    "name": "Foxtail palm",
    "note": "Make a little shade for your day.",
    "cost": 350,
    "leaf": "#507D5A",
    "light": "#9BB77F",
    "family": "Palm",
    "design": {
      "shape": "palm",
      "seed": 62,
      "accent": "#D4A66C"
    }
  },
  "sagopalm": {
    "name": "Sago palm",
    "note": "Make a little shade for your day.",
    "cost": 375,
    "leaf": "#3D8069",
    "light": "#89B895",
    "family": "Palm",
    "design": {
      "shape": "palm",
      "seed": 63,
      "accent": "#D4C18B"
    }
  },
  "travellerpalm": {
    "name": "Traveller palm",
    "note": "Make a little shade for your day.",
    "cost": 400,
    "leaf": "#507D5A",
    "light": "#9BB77F",
    "family": "Palm",
    "design": {
      "shape": "palm",
      "seed": 64,
      "accent": "#D4A66C"
    }
  },
  "weepingbirch": {
    "name": "Weeping birch",
    "note": "Let the busy moments soften.",
    "cost": 25,
    "leaf": "#6E916A",
    "light": "#B6C58A",
    "family": "Weeping",
    "design": {
      "shape": "weeping",
      "seed": 65,
      "accent": "#D8DCA6"
    }
  },
  "weepingcherry": {
    "name": "Weeping cherry",
    "note": "Let the busy moments soften.",
    "cost": 50,
    "leaf": "#779887",
    "light": "#C6D4B0",
    "family": "Weeping",
    "design": {
      "shape": "weeping",
      "seed": 66,
      "accent": "#E7D4B8"
    }
  },
  "peppertree": {
    "name": "Pepper tree",
    "note": "Let the busy moments soften.",
    "cost": 75,
    "leaf": "#6E916A",
    "light": "#B6C58A",
    "family": "Weeping",
    "design": {
      "shape": "weeping",
      "seed": 67,
      "accent": "#D8DCA6"
    }
  },
  "casuarina": {
    "name": "Coastal casuarina",
    "note": "Let the busy moments soften.",
    "cost": 100,
    "leaf": "#779887",
    "light": "#C6D4B0",
    "family": "Weeping",
    "design": {
      "shape": "weeping",
      "seed": 68,
      "accent": "#E7D4B8"
    }
  },
  "goldenwillow": {
    "name": "Golden willow",
    "note": "Let the busy moments soften.",
    "cost": 125,
    "leaf": "#6E916A",
    "light": "#B6C58A",
    "family": "Weeping",
    "design": {
      "shape": "weeping",
      "seed": 69,
      "accent": "#D8DCA6"
    }
  },
  "dragontree": {
    "name": "Dragon tree",
    "note": "Slow growth still counts as growth.",
    "cost": 150,
    "leaf": "#788B66",
    "light": "#BCC69A",
    "family": "Desert",
    "design": {
      "shape": "bottle",
      "seed": 70,
      "accent": "#DDA579"
    }
  },
  "joshuatree": {
    "name": "Joshua tree",
    "note": "Slow growth still counts as growth.",
    "cost": 175,
    "leaf": "#648A71",
    "light": "#A9BDA0",
    "family": "Desert",
    "design": {
      "shape": "bottle",
      "seed": 71,
      "accent": "#D49B80"
    }
  },
  "aloetree": {
    "name": "Tree aloe",
    "note": "Slow growth still counts as growth.",
    "cost": 200,
    "leaf": "#788B66",
    "light": "#BCC69A",
    "family": "Desert",
    "design": {
      "shape": "bottle",
      "seed": 72,
      "accent": "#DDA579"
    }
  },
  "desertrose": {
    "name": "Desert rose",
    "note": "Slow growth still counts as growth.",
    "cost": 225,
    "leaf": "#648A71",
    "light": "#A9BDA0",
    "family": "Desert",
    "design": {
      "shape": "bottle",
      "seed": 73,
      "accent": "#D49B80"
    }
  },
  "bottletree": {
    "name": "Bottle tree",
    "note": "Slow growth still counts as growth.",
    "cost": 250,
    "leaf": "#788B66",
    "light": "#BCC69A",
    "family": "Desert",
    "design": {
      "shape": "bottle",
      "seed": 74,
      "accent": "#DDA579"
    }
  },
  "saguaro": {
    "name": "Saguaro",
    "note": "Slow growth still counts as growth.",
    "cost": 275,
    "leaf": "#648A71",
    "light": "#A9BDA0",
    "family": "Desert",
    "design": {
      "shape": "cactus",
      "seed": 75,
      "accent": "#D49B80"
    }
  },
  "pricklypear": {
    "name": "Prickly pear",
    "note": "Slow growth still counts as growth.",
    "cost": 300,
    "leaf": "#788B66",
    "light": "#BCC69A",
    "family": "Desert",
    "design": {
      "shape": "cactus",
      "seed": 76,
      "accent": "#DDA579"
    }
  },
  "goldenbamboo": {
    "name": "Golden bamboo",
    "note": "Leave a little space to breathe.",
    "cost": 325,
    "leaf": "#5B8759",
    "light": "#A4BD82",
    "family": "Grove",
    "design": {
      "shape": "bamboo",
      "seed": 77,
      "accent": "#D6D3A5"
    }
  },
  "blackbamboo": {
    "name": "Black bamboo",
    "note": "Leave a little space to breathe.",
    "cost": 350,
    "leaf": "#476F65",
    "light": "#8BAE94",
    "family": "Grove",
    "design": {
      "shape": "bamboo",
      "seed": 78,
      "accent": "#C9D3A5"
    }
  },
  "giantbamboo": {
    "name": "Giant bamboo",
    "note": "Leave a little space to breathe.",
    "cost": 375,
    "leaf": "#5B8759",
    "light": "#A4BD82",
    "family": "Grove",
    "design": {
      "shape": "bamboo",
      "seed": 79,
      "accent": "#D6D3A5"
    }
  },
  "fern": {
    "name": "Tree fern",
    "note": "Leave a little space to breathe.",
    "cost": 400,
    "leaf": "#476F65",
    "light": "#8BAE94",
    "family": "Grove",
    "design": {
      "shape": "fern",
      "seed": 80,
      "accent": "#C9D3A5"
    }
  },
  "crystal": {
    "name": "Crystal grove",
    "note": "An original little world, grown by you.",
    "cost": 25,
    "leaf": "#B17F99",
    "light": "#E3BDCC",
    "family": "Imagined",
    "design": {
      "shape": "crystal",
      "seed": 81,
      "accent": "#F6DEBC"
    }
  },
  "starlight": {
    "name": "Starlight tree",
    "note": "An original little world, grown by you.",
    "cost": 50,
    "leaf": "#8E83B3",
    "light": "#C2BDDF",
    "family": "Imagined",
    "design": {
      "shape": "cloud",
      "seed": 82,
      "accent": "#E8D9F1"
    }
  },
  "cloudcotton": {
    "name": "Cloud cotton",
    "note": "An original little world, grown by you.",
    "cost": 75,
    "leaf": "#6F96A9",
    "light": "#B6D3D6",
    "family": "Imagined",
    "design": {
      "shape": "cloud",
      "seed": 83,
      "accent": "#FFF0B8"
    }
  },
  "coral": {
    "name": "Coral garden",
    "note": "An original little world, grown by you.",
    "cost": 100,
    "leaf": "#B17F99",
    "light": "#E3BDCC",
    "family": "Imagined",
    "design": {
      "shape": "coral",
      "seed": 84,
      "accent": "#F6DEBC"
    }
  },
  "firefly": {
    "name": "Firefly tree",
    "note": "An original little world, grown by you.",
    "cost": 125,
    "leaf": "#8E83B3",
    "light": "#C2BDDF",
    "family": "Imagined",
    "design": {
      "shape": "broadleaf",
      "seed": 85,
      "accent": "#E8D9F1"
    }
  },
  "mossyarch": {
    "name": "Moss arch",
    "note": "An original little world, grown by you.",
    "cost": 150,
    "leaf": "#6F96A9",
    "light": "#B6D3D6",
    "family": "Imagined",
    "design": {
      "shape": "arch",
      "seed": 86,
      "accent": "#FFF0B8"
    }
  },
  "rainbow": {
    "name": "Rainbow evergreen",
    "note": "An original little world, grown by you.",
    "cost": 175,
    "leaf": "#B17F99",
    "light": "#E3BDCC",
    "family": "Imagined",
    "design": {
      "shape": "conifer",
      "seed": 87,
      "accent": "#F6DEBC"
    }
  }
} as const;
