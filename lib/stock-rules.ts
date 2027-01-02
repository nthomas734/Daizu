// These are matching candidates only. The caller owns exact stock, printed
// alternatives, batch readiness and whether to accept a stand-in.
type StockRule = {
  role: 'pour' | 'garnish' | 'rinse' | 'dash';
  equivalent?: string;
  standIn?: { name: string; note: string };
};

export const EXTRA_STOCK: { name: string; group_name: string; bottle?: string }[] = [];

// Use the inventory spelling, including accents, case and punctuation. The
// generic name is a second way to cover the item, never a rename of the line.
const classes = new Map<string, string>();
function alias(name: string, ...labels: string[]) {
  for (const label of labels) classes.set(label, name);
}

function extra(group_name: string, name: string, ...labels: string[]) {
  EXTRA_STOCK.push({ name, group_name });
  alias(name, ...labels);
}

// Spirits. Keep proof, style, aging and flavoured variants separate.
alias('Gin', 'Plymouth gin', 'Tanqueray gin', 'Tanqueray No. Ten gin', 'Beefeater gin', 'Fords gin');
alias(
  'Vodka',
  'Woody Creek vodka',
  'Absolut Elyx vodka',
  'Karlsson’s Gold vodka',
  'Belvedere vodka',
  'Smirnoff vodka',
  'Aylesbury Duck vodka',
);
alias('Bourbon', 'Maker’s Mark bourbon whisky', 'Booker’s bourbon whiskey', 'Buffalo Trace bourbon whiskey');
alias('Rye', 'Sazerac rye whiskey', 'Wild Turkey 101 proof rye whiskey', 'Rittenhouse bonded rye whiskey');
alias(
  'Blended Scotch',
  'Johnnie Walker Black blended Scotch whisky',
  'Dewar’s White Label blended Scotch whisky',
  'Dewar’s 12-year blended Scotch whisky',
  'Compass Box Oak Cross blended malt Scotch whisky',
);
alias('Peated Scotch', 'Bruichladdich Octomore Scotch whisky');
alias('White rum', 'Bacardi Heritage white rum', 'Caña Brava 3-year-old rum');
alias('Aged rum', 'Havana Club Añejo 7 Años rum', 'Bacardi 8-year rum', 'Zacapa 23 rum');
alias('Banks 5-Island rum', 'Banks 5-Island white rum');
alias('Blanc rhum agricole', 'Clément Premiére Canne rhum');
alias('Jamaican rum', 'Appleton Estate Reserve rum');
alias(
  'Blanco tequila',
  'El Tesoro Platinum tequila',
  'Siete Leguas blanco tequila',
  'Casa Dragones blanco tequila',
);
alias(
  'Reposado tequila',
  'Siete Leguas reposado tequila',
  'L&J reposado tequila',
  'Partida reposado tequila',
  'Siembra Azul reposado tequila',
);
alias('Mezcal', 'Del Maguey Minero mezcal', 'Del Maguey Vida mezcal');
alias(
  'Cognac',
  'Rémy Martin VSOP cognac',
  'Pierre Ferrand 1840 cognac',
  'Hine H cognac',
  'Louis Royer Force 53 cognac',
  'Martell Cordon Bleu cognac',
);

extra(
  'Spirits',
  'Absinthe',
  'Vieux Pontarlier absinthe',
  'Jade Nouvelle Orleans absinthe',
  'Pernod absinthe',
);
extra('Spirits', 'Aged rhum agricole', 'Neisson Réserve Spéciale rhum agricole');
extra('Spirits', 'Apple brandy', 'Laird’s apple brandy', 'Laird’s applejack');
extra('Spirits', 'Barrel-aged gin', 'Reisetbauer barrel-aged blue gin');
extra('Spirits', 'Bison grass vodka', 'Żubrówka bison grass vodka');
extra('Spirits', 'Bonded bourbon', 'Old Grand-Dad bonded bourbon whiskey');
extra('Spirits', 'Buddha’s Hand vodka', 'DSP CA 162 Buddha’s Hand vodka');
extra('Spirits', 'Cachaça', 'Leblon cachaça');
extra('Spirits', 'Canadian rye', 'Lot No. 40 Canadian rye whisky');
extra('Spirits', 'Cherry eau de vie', 'Reisetbauer wild cherry eau de vie');
extra('Spirits', 'Citron vodka', 'Absolut Citron');
extra(
  'Spirits',
  'Irish whiskey',
  'Redbreast 12-year Irish whiskey',
  'Bushmills Original Irish whiskey',
  'Powers Irish whiskey',
);
extra('Spirits', 'Navy-strength gin', 'Perry’s Tot "navy-strength" gin');
extra('Spirits', 'Old Tom gin', 'Hayman’s Old Tom gin');
extra('Spirits', 'Peach brandy', 'Peach Street Distillers peach brandy');
extra('Spirits', 'Pisco', 'La Diablada pisco', 'Campo de Encanto pisco');
extra('Spirits', 'Tennessee whiskey', 'George Dickel No. 12 Tennessee whisky');

alias('Apricot liqueur', 'Domaine Roulot L’Abricot du Roulot liqueur');
alias('Coffee liqueur', 'Kahlúa Especial');
alias('Crème de cassis', 'Lejay crème de cassis', 'Giffard crème de cassis');
alias('Maraschino liqueur', 'Luxardo maraschino liqueur');
alias('Orange bitters', 'Regan’s bitters');

const liqueurs = 'Liqueurs & bitters';
extra(liqueurs, 'Génépy');
extra(liqueurs, 'Herbsaint');
extra(liqueurs, 'Abbott’s bitters', 'Tempus Fugit Abbott’s bitters');
extra(liqueurs, 'Allspice liqueur', 'Bitter Truth Pimento Dram allspice liqueur');
extra(liqueurs, 'Banane du Brésil', 'Giffard Banane du Bresil');
extra(liqueurs, 'Becherovka', 'Becherovka liqueur');
extra(liqueurs, 'Celery bitters', 'Miracle Mile celery bitters');
extra(liqueurs, 'China-China Amer', 'Bigallet China-China Amer liqueur');
extra(liqueurs, 'Crème de violette', 'Rothman & Winter crème de violette');
extra(liqueurs, 'Damson gin liqueur', 'Averell Damson gin liqueur');
extra(liqueurs, 'Dark crème de cacao', 'Tempus Fugit crème de cacao (dark)');
extra(liqueurs, 'Dry curaçao', 'Pierre Ferrand dry curaçao');
extra(liqueurs, 'Pernod pastis', 'Pernod');
extra(liqueurs, 'Pimm’s No. 1', 'Pimm’s #1 Cup');
extra(liqueurs, 'Sloe gin', 'Plymouth sloe gin');
extra(liqueurs, 'Suze', 'Suze Saveur D’Autrefois');
extra(liqueurs, 'Swedish punsch', 'Carlshamns Flaggpunsch');
extra(liqueurs, 'Velvet Falernum', 'John D. Taylor’s Velvet Falernum');
extra(
  liqueurs,
  'White crème de cacao',
  'Marie Brizard crème de cacao (white)',
  'Giffard crème de cacao (white)',
);
extra(liqueurs, 'White crème de menthe', 'Tempus Fugit crème de menthe (white)');
extra(liqueurs, 'Wild sour cherry liqueur', 'Cazottes Wild Sour Cherry liqueur');
extra(liqueurs, 'Xocolatl mole bitters', 'Bittermens Xocolatl mole bitters');

alias('Dry vermouth', 'Noilly Prat dry vermouth', 'Dolin dry vermouth');
alias('Bianco vermouth', 'Dolin Blanc vermouth', 'Alessio vermouth bianco');
alias(
  'Sweet vermouth',
  'Martini Grand Lusso sweet vermouth',
  'Cocchi vermouth di Torino',
  'Martini Rosso vermouth',
  'Carpano Antica Formula vermouth',
  'Vya sweet vermouth',
);
alias('Manzanilla sherry', 'Valdespino Deliciosa manzanilla sherry');
alias(
  'Sparkling wine',
  'Follador prosecco',
  'Bollinger brut champagne NV',
  'Robert Moncuit Grand Cru brut champagne',
  'Savart l’Ouverture champagne',
  'Robert Moncuit Blanc de Blancs champagne',
);

const wine = 'Wine & beer';
extra(wine, 'Chardonnay', 'Channing Daughters Scuttlehole chardonnay');
extra(
  wine,
  'Cream sherry',
  'Lustau Solera Reserva "Capataz Andrés" Deluxe cream sherry',
  'Lustau Solera Reserva Deluxe "Capataz Andrés" cream sherry',
);
extra(wine, 'Czech pilsner', 'Czechvar pilsner');
extra(wine, 'East India Solera sherry', 'Lustau East India Solera sherry');
extra(wine, 'Hard apple cider', 'unfiltered hard apple cider');
extra(wine, 'Kina L’Aéro d’Or', 'Tempus Fugit Kina L’Aéro d’Or');
extra(wine, 'Palo cortado sherry', 'Lustau palo cortado sherry', 'Lustau Palo Cortado Península sherry');
extra(wine, 'Port', 'Quinta do Noval Black port');
extra(wine, 'Rainwater madeira', 'Rare Wine Co. rainwater madeira');
extra(wine, 'Sercial madeira', 'Blandy’s 5-year Sercial madeira');
extra(wine, 'Sparkling apple cider', 'Dupont sparkling apple cider');

alias('Demerara syrup', 'Meehan’s Demerara syrup');
alias('Simple syrup', 'Meehan’s simple syrup');
alias('Grenadine', 'Jack Rudy grenadine');
alias('Orgeat syrup', 'Small Hand Foods orgeat');
alias('Pineapple gum syrup', 'Small Hand Foods pineapple gum syrup');
alias('Canned pineapple juice', 'pineapple juice');
alias('Soda water', 'club soda');
alias('Tonic water', 'East Imperial Burma tonic water');
extra('Mixers', 'Ginger ale', 'Q ginger ale');
extra('Mixers', 'Ginger beer', 'Fentimans ginger beer');
extra('Mixers', 'Sugarcane syrup', 'Petite Canne sugarcane syrup');
extra('Mixers', 'Unsweetened cranberry juice', 'cranberry juice (unsweetened)');

alias('Blackberries', 'blackberry');
alias('Cucumber', 'cucumber wheel', 'cucumber slices', 'cucumber slice', 'cucumber wheels', 'cucumber spear');
alias('Grapefruit', 'grapefruit juice', 'grapefruit wedge', 'grapefruit twist');
alias(
  'Lemon',
  'lemon juice',
  'lemon wedge',
  'lemon twist',
  'spiral lemon twist',
  'lemon peel',
  'lemon wheel',
);
alias(
  'Lime',
  'lime juice',
  'lime shell',
  'lime wedge',
  'Persian (also known as Tahiti) lime',
  'lime wheel',
  'lime disk',
);
alias('Mint', 'mint leaves', 'mint sprig', 'mint sprigs', 'mint leaf');
alias('Orange', 'orange wheel', 'orange wedge', 'orange twist', 'clove-studded orange twist', 'orange juice');
alias('Passion fruit purée', 'Boiron passion fruit puree');
alias('Pineapple', 'pineapple leaf', 'pineapple spear');
extra('Fresh', 'Apple', 'apple fan');
extra('Fresh', 'Celery', 'celery stalk');
extra('Fresh', 'Dill', 'fresh dill');
extra('Fresh', 'Honey yogurt', 'Noosa honey yogurt');
extra('Fresh', 'Vanilla ice cream', 'Häagen-Dazs vanilla ice cream');
extra('Fresh', 'Whole eggs', 'whole egg');

alias('Salt', 'kosher salt');
alias('Whole nutmeg', 'nutmeg');
alias('Brandied cherries', 'brandied cherry', 'Cocktail cherries', 'Griottine cherries');
extra('Pantry', 'Apple butter', 'Red Jacket apple butter');
extra('Pantry', 'Bloody Mary spice mix', 'La Boîte Bloody Mary spice mix');
extra('Pantry', 'Cholula', 'Cholula hot sauce');
extra('Pantry', 'Horseradish', 'Gold’s horseradish');
extra('Pantry', 'Maggi seasoning', 'Maggi seasoning sauce');
extra('Pantry', 'Maple syrup', 'Grade A dark amber maple syrup');
extra('Pantry', 'Matcha', 'matcha tea powder');
extra('Pantry', 'Olives', 'olive');
extra('Pantry', 'Pickled baby peaches', 'pickled baby peach');
extra('Pantry', 'Raspberry gum syrup', 'Small Hand Foods raspberry gum syrup');
extra('Pantry', 'Shortbread cookies', 'Scottish shortbread cookies');
extra('Pantry', 'Valentina', 'Valentina hot sauce');
extra('Pantry', 'Worcestershire sauce', 'Lea & Perrins Worcestershire sauce');

// A role only applies if all three fields still match. Use the stored position,
// which can have gaps where an equipment line was omitted from the menu.
type Line = [entry: number, position: number];
const key = (entry: number, position: number, name: string) => `${entry}:${position}:${name}`;
const roles = new Map<string, StockRule['role']>();
function mark(role: StockRule['role'], name: string, ...lines: Line[]) {
  for (const [entry, position] of lines) roles.set(key(entry, position, name), role);
}

// A mixed line (muddled fruit plus garnish, for example) stays required.
function garnish(name: string, ...lines: Line[]) {
  mark('garnish', name, ...lines);
}

garnish('Espresso beans', [4, 5]);
garnish('Cucumber', [6, 4]);
garnish('Cinnamon', [7, 3], [141, 3]);
garnish('Orange', [7, 4], [8, 6], [18, 7], [21, 4], [23, 3], [27, 4], [31, 5], [36, 5], [41, 4], [43, 7]);
garnish('Starfruit', [9, 7]);
garnish('Edible orchid', [9, 8], [32, 6], [38, 6]);
garnish('Cocktail cherries', [11, 6], [12, 4], [18, 8], [33, 5]);
garnish('Caviar', [12, 5]);
garnish('Dehydrated blood orange wheel', [14, 5]);
garnish('Lemon', [15, 4], [19, 3], [29, 3], [33, 4], [40, 4]);
garnish('Dehydrated lemon wheel', [17, 4]);
garnish('Sage', [18, 6], [45, 4]);
garnish('Mint', [20, 4], [22, 6], [53, 5]);
garnish('Brandied cherries', [21, 5], [102, 5], [110, 3]);
garnish('Edible sakura leaf', [22, 6]);
garnish('Pineapple', [25, 5]);
garnish('Whole nutmeg', [25, 6]);
garnish('Black pepper tincture', [29, 4]);
garnish('Edible flower', [32, 6], [38, 6]);
garnish('Peychaud’s bitters', [32, 7]);
garnish('Rosemary', [34, 6]);
garnish('Guerrero Mexican spice rub', [44, 0]);
garnish('Tajín', [44, 0]);
garnish('Griottine cherries', [45, 5]);
garnish('Pop Rocks rim', [46, 0]);
garnish('Gummy candies', [46, 7]);

garnish('lemon wedge', [48, 5], [112, 3]);
garnish('Bison grass', [49, 2]);
garnish('fresh dill', [50, 3]);
garnish('Aftel black pepper essence', [50, 4]);
garnish('pickled baby peach', [51, 4]);
garnish('celery stalk', [52, 8]);
garnish('lime shell', [54, 3]);
garnish('Candied ginger', [54, 4], [124, 5], [125, 7]);
garnish('lemon twist', [55, 3], [58, 4], [63, 2], [77, 4], [103, 4], [111, 3], [123, 5], [136, 3]);
garnish('Sal de gusano', [56, 5]);
garnish('Salt', [56, 6]);
garnish('lime wedge', [56, 7], [86, 2], [108, 3], [120, 5]);
garnish('cucumber wheel', [57, 2], [68, 7]);
garnish('orange wheel', [60, 3], [62, 3]);
garnish('Raspberries', [60, 4]);
garnish('Blueberries', [60, 4]);
garnish('Blackberries', [60, 4]);
garnish('orange wedge', [61, 2]);
garnish('spiral lemon twist', [64, 2]);
garnish('pineapple leaf', [66, 5]);
garnish('lime wheel', [69, 5], [85, 2], [107, 3]);
garnish('mint sprig', [71, 5], [105, 5], [140, 4]);
garnish('nutmeg', [72, 6], [137, 4]);
garnish('orange twist', [73, 3], [75, 3], [79, 4], [88, 5], [97, 4], [104, 5], [113, 3], [115, 3], [121, 5]);
garnish('lemon peel', [87, 2], [99, 5]);
garnish('olive', [87, 3]);
garnish('clove-studded orange twist', [89, 4]);
garnish('lemon wheel', [90, 5], [124, 4]);
garnish('apple fan', [91, 3]);
garnish('mint sprigs', [93, 3]);
garnish('Scottish shortbread cookies', [96, 3]);
garnish('brandied cherry', [98, 5], [133, 3]);
garnish('Cloves', [112, 4]);
garnish('Ground chile', [116, 3], [125, 8]);
garnish('kosher salt', [117, 3], [120, 4]);
garnish('grapefruit wedge', [117, 4]);
garnish('blackberry', [124, 6]);
garnish('cucumber slice', [125, 6]);
garnish('grapefruit twist', [126, 3]);
garnish('Angostura bitters', [127, 4]);
garnish('pineapple spear', [128, 4]);
garnish('mint leaf', [135, 7], [139, 2]);
garnish('cucumber spear', [135, 8]);

mark('rinse', 'Vieux Pontarlier absinthe', [78, 4]);
mark('rinse', 'Jade Nouvelle Orleans absinthe', [99, 4]);
mark('rinse', 'Bitter Truth Pimento Dram allspice liqueur', [102, 4]);
mark('rinse', 'Pernod', [122, 3]);

mark(
  'dash',
  'Angostura bitters',
  [3, 3],
  [16, 2],
  [21, 3],
  [31, 4],
  [34, 4],
  [36, 4],
  [42, 7],
  [58, 2],
  [97, 3],
  [99, 3],
  [104, 4],
  [110, 2],
  [121, 4],
  [131, 4],
);
mark('dash', 'Peychaud’s bitters', [5, 4], [9, 6], [40, 3], [99, 2]);
mark('dash', 'Orange bitters', [8, 5], [16, 3], [21, 2], [27, 3], [41, 3]);
mark('dash', 'Saline solution', [9, 5], [35, 4]);
mark('dash', 'Hibiscus-infused orange bitters', [18, 5]);
mark('dash', 'Rhubarb bitters', [30, 4]);
mark('dash', 'Bittercube Jamaican No. 2 Bitters', [33, 3]);
mark('dash', 'Scrappy’s Fire Tincture', [34, 5]);
mark('dash', 'Cardamom bitters', [38, 5]);
mark('dash', 'Lemon bitters', [41, 2]);
mark('dash', 'Bitter Ex Broken-Hearted bitters', [44, 5]);
mark('dash', 'Bitter Ex Hot & Bothered bitters', [44, 6]);
mark('dash', 'Bourbon vanilla extract', [47, 4]);
mark('dash', 'Regan’s bitters', [58, 3]);
mark('dash', 'Tempus Fugit Abbott’s bitters', [74, 4], [89, 3]);
mark('dash', 'Boker’s bitters', [79, 3]);
mark('dash', 'Orange flower water', [80, 6]);
mark('dash', 'Bittermens Xocolatl mole bitters', [116, 2]);
mark('dash', 'Miracle Mile celery bitters', [126, 2]);
mark('dash', 'Green food coloring', [140, 3]);

function standIn(entry: number, position: number, item: string, role: StockRule['role']) {
  switch (item) {
    case 'Aperol':
      if (entry === 17 && position === 1)
        return { name: 'Campari', note: 'More bitter. Drop to 0.5 oz to soften.' };
      break;
    case 'Absinthe':
    case 'Pernod pastis':
      if (role === 'rinse') return { name: 'Herbsaint', note: 'Fine as a rinse.' };
      if (role === 'dash') return { name: 'Herbsaint', note: 'Use only a dash.' };
      break;
    case 'Green Chartreuse':
      return { name: 'Génépy', note: 'Lighter and less intense than Green Chartreuse.' };
    case 'Yellow Chartreuse':
      return { name: 'Strega', note: 'Expect a stronger saffron note.' };
    case 'Dry curaçao':
      return { name: 'Cointreau', note: 'A brighter orange flavor with less spice.' };
    case 'Kina L’Aéro d’Or':
    case 'Cocchi Americano':
      return { name: 'Lillet Blanc', note: 'A little less bitter.' };
    case 'Bianco vermouth':
      return { name: 'Lillet Blanc', note: 'More citrus, with a different herbal finish.' };
    case 'White crème de cacao':
      return { name: 'Dark crème de cacao', note: 'The drink will be darker.' };
    case 'Navy-strength gin':
      if (entry === 81 && position === 0) return { name: 'Gin', note: 'Lower proof than navy-strength gin.' };
      break;
    case 'Canadian rye':
      if (entry === 97 && position === 0)
        return { name: 'Rye', note: 'A spicier rye than the Canadian original.' };
      break;
  }
}

export function stockRule(entry: number, position: number, name: string): StockRule {
  const role = roles.get(key(entry, position, name)) ?? 'pour';
  const equivalent = name === 'rum' && entry === 70 && position === 0 ? 'White rum' : classes.get(name);
  const substitute = standIn(entry, position, equivalent ?? name, role);
  const rule: StockRule = { role };
  if (equivalent) rule.equivalent = equivalent;
  if (substitute) rule.standIn = substitute;
  return rule;
}
