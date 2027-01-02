import 'server-only';
import type { BookDrink } from '@/lib/menu';

type FlightCopy = {
  label: string;
  short: string;
  menu: string;
  note: string;
  story?: string | null;
  by: string;
};

type Original = Pick<FlightCopy, 'label' | 'note' | 'story'> & { order: number };
type Entry = [book: string, title: string, short: string, menu: string, original?: Original];

const chicago = 'Chicago Cocktails';
const meehan = 'Meehan’s Bartender Manual';

// Reading order for the full menu. Keep related pours side by side, from
// spritzes through sours and stirred drinks to dessert and hot drinks.
// The original eight have their own sequence and detail copy.
const flight: Entry[] = [
  // Aperitifs and sparkling wine
  [meehan, 'Venetian Spritz', 'Aperol · light & bubbly', 'Aperol and prosecco with a bittersweet burst of orange.'],
  [chicago, 'Breakfast Spritzer', 'Aperol · tangy & bitter', 'Fresh grapefruit sharpens this sparkling Aperol spritz.'],
  [meehan, 'Kir', 'White wine · soft & fruity', 'Cold Chardonnay with sweet blackcurrant and a lemon twist.'],
  [meehan, 'Champagne Cocktail', 'Champagne · dry & spiced', 'Dry Champagne sweetens as a bitters-soaked cube dissolves.'],
  [chicago, 'French 75', 'Cognac · round & sparkling', 'Lemon and sparkling wine over cognac, honey and orange peel.'],
  [meehan, 'French 75 · After Judge Jr.', 'Gin · crisp & sparkling', 'A brisk gin sour with fresh lemon and dry Champagne.'],
  [meehan, 'Airmail', 'Rum · bright & honeyed', 'Dry Champagne lifts a mellow rum sour with honey and lime.'],
  [meehan, 'Rosy Cheeks · Jim Meehan', 'Whiskey · fruity & fizzy', 'Tart sloe gin and dark cacao in a sparkling whiskey sour.'],
  [meehan, 'Hans Solo · PDT', 'Gin · dry & nutty', 'Aged gin, nutty Madeira and apricot under dry Champagne.'],
  [meehan, 'Jimmie Roosevelt', 'Cognac · herbal & bright', 'Cognac and Champagne with a float of green Chartreuse.'],
  [chicago, 'Super Bitter #2', 'Riesling · bitter & fizzy', 'Two bitter aperitifs, gin and citrus in sparkling Riesling.'],
  [chicago, 'Lake Effect', 'Vodka · cool & herbal', 'A fizzy vodka sour with cucumber, lime and green Chartreuse.'],

  // Coolers and highballs
  [meehan, 'Nurse · Jim Meehan', 'Vermouth · light & dry', 'Dry vermouth and soda with the cool snap of cucumber.'],
  [meehan, 'Gin and Tonic', 'Gin · piney & dry', 'Piney gin, lively tonic bubbles and a wedge of lime.'],
  [chicago, 'Becky', 'Vodka · light & fizzy', 'A tall, lightly sweet vodka limeade with grapefruit fizz.', {
    order: 2,
    label: 'Becky',
    note: 'Crisp limeade over ice, with vodka and a little simple syrup. Grapefruit sparkling water gives it a dry, bubbly finish.',
  }],
  [meehan, 'Five Island Flamingo · Jim Meehan', 'Rum · tart & fizzy', 'Pink grapefruit soda gives white rum and lime a bitter edge.'],
  [meehan, 'Paloma', 'Tequila · salty & bright', 'Fizzy grapefruit, reposado and lime with a rim of salt.'],
  [chicago, 'The Pink Line', 'Rum · juicy & tangy', 'Tart watermelon shrub and rum topped with grapefruit soda.'],
  [chicago, 'El Rebujito', 'Sherry · dry & minty', 'Dry sherry and lemon fizz with mint and a hint of almond.'],
  [meehan, 'Parkside Fizz · Gramercy Tavern', 'Vodka · minty & bright', 'A minty lemon fizz with citrus vodka and soft almond.'],
  [meehan, 'Mojito', 'Rum · cool & minty', 'Fresh mint, white rum and lime with a splash of soda.'],
  [meehan, 'Pimm’s Cup', 'Pimm’s · fruity & cool', 'Herbal Pimm’s, cucumber and lemon with a splash of ginger ale.'],
  [meehan, 'Green Tea Punch · Jim Meehan', 'Rum · grassy & cool', 'Grassy sencha and mint with rum, lime and grated nutmeg.'],
  [chicago, 'Sakura Highball', 'Whisky · crisp & fruity', 'Japanese whisky and soft sake with apple and yuzu fizz.'],
  [meehan, 'Tatanka', 'Vodka · crisp & grassy', 'Sparkling apple cider and fragrant bison grass vodka.'],
  [meehan, 'Stone Fence', 'Bourbon · mellow & sweet', 'Dark maple syrup rounds out bourbon and hard apple cider.'],
  [meehan, 'Czechmate · Jim Meehan', 'Vodka · crisp & spiced', 'Cold pilsner, vodka and lemon with warm herbal spice.'],
  [meehan, 'Moscow Mule · Jack Morgan & John G. Martin', 'Vodka · zesty & fizzy', 'Icy vodka, sharp lime and ginger beer with a candied bite.'],
  [meehan, 'French Maid · Jim Meehan', 'Cognac · cool & spicy', 'Ginger warms a cool mix of cognac, mint, cucumber and lime.'],
  [meehan, 'El Diablo · After Trader Vic', 'Tequila · fruity & spicy', 'Blackcurrant softens the bite of ginger, lemon and tequila.'],

  // Savory, green and briny
  [meehan, 'Bloody Mary · King Cole Bar', 'Vodka · savory & hot', 'Tomato and vodka with a citrus tang and horseradish heat.'],
  [meehan, 'Michelada', 'Beer · tangy & spicy', 'Dark beer, lime and hot sauce with a salty, spiced rim.'],
  [meehan, 'Gold Coast · Jim Meehan', 'Vodka · savory & peppery', 'Fresh dill and black pepper over vodka and Swedish punch.'],
  [meehan, 'San Miguel · Jim Meehan', 'Tequila · savory & crisp', 'Blanco tequila with celery bitters and grapefruit oil.'],
  [meehan, 'Green Thumb · PDT in Tokyo', 'Rum · fresh & floral', 'Celery, lime and elderflower with rum and a hint of matcha.'],
  [chicago, 'Picklebaiquiri', 'Rum · briny & tart', 'Pickle brine adds a salty bite to rum and fresh lime.'],

  // Lime, cane and tropical fruit
  [meehan, 'Ti’ Punch', 'Rum · grassy & bold', 'Aged cane rum with a touch of sweetness and a squeeze of lime.'],
  [meehan, 'Caipirinha', 'Cachaça · juicy & sharp', 'Fresh lime, grassy cachaça and a bittersweet bite of peel.'],
  [meehan, 'Daiquiri · Simple syrup', 'Rum · clean & tart', 'Cold white rum and fresh lime softened by a little sugar.'],
  [chicago, 'Floridita #3', 'Rum · frosty & tart', 'A frosty blend of two white rums, grapefruit and cherry.'],
  [meehan, 'Hemingway Daiquiri · La Florida · Blended', 'Rum · blended & frosty', 'A snowy blend of white rum, grapefruit, lime and maraschino.'],
  [meehan, 'Hemingway Daiquiri · Jim Meehan · Shaken', 'Rum · shaken & tart', 'A shaken lime sour with grapefruit and a dry cherry finish.'],
  [chicago, 'Intro to Agricole', 'Rum · grassy & juicy', 'Grassy cane rum, ripe watermelon and a tart green apple bite.'],
  [chicago, 'The Hotel Nacional', 'Rum · lush & tangy', 'Pineapple rum and lime give way to soft, ripe apricot.'],
  [meehan, 'Mai Tai · Trader Vic', 'Rum · nutty & tart', 'Two rums and sharp lime with orange, almond and fresh mint.'],
  [meehan, 'Piña Colada · Caribe Hilton', 'Rum · frosty & creamy', 'Frosty coconut sorbet, pineapple and rum with a snap of lime.'],
  [chicago, 'Bamboo Banga', 'Tequila · lush & fruity', 'Pineapple, strawberry and banana with tequila and fresh sage.'],
  [chicago, 'Kiss and Tell', 'Tequila · creamy & smoky', 'A creamy watermelon and tequila fizz with a hint of smoke.'],
  [chicago, 'The Disco Flip', 'Mezcal · cool & smoky', 'Cool cucumber and sweet melon give way to smoky mezcal.'],
  [meehan, 'Mezcal Mule · Jim Meehan', 'Mezcal · sharp & spicy', 'Smoky mezcal, ginger and passion fruit with a dusting of chile.'],

  // Margaritas, agave and spice
  [meehan, 'Tommy’s Margarita · Book', 'Tequila · mellow & tart', 'Reposado and fresh lime with soft agave sweetness over ice.'],
  [meehan, 'Tommy’s Margarita · Julio Bermejo · Restaurant', 'Tequila · whole lime & agave', 'A goblet of reposado, house agave and a whole fresh lime.'],
  [meehan, 'Margarita', 'Tequila · bright & salty', 'Blanco tequila, lime and orange with salt on half the rim.'],
  [chicago, 'Torali Margarita', 'Tequila · tangy & fruity', 'Wild strawberry, lemon and bitter orange in a tequila sour.'],
  [chicago, 'Parallelogram', 'Tequila · tangy & spicy', 'Aperol gives this spicy tequila sour a bitter orange bite.'],
  [chicago, 'Oaxacan on Broken Glass', 'Mezcal · smoky & hot', 'Mezcal and lime with ancho heat and torched rosemary.'],
  [meehan, 'Witch’s Kiss · PDT', 'Tequila · spiced & tart', 'Apple butter and sweet herbs soften a lemony tequila sour.'],
  [meehan, 'Jack Rose', 'Apple brandy · tart & fruity', 'Apple brandy and tart lemon with a blush of pomegranate.'],

  // Bright sours and silky foams
  [chicago, 'Paper Plane', 'Bourbon · bright & bittersweet', 'Tart lemon, mellow bourbon and a bittersweet orange finish.', {
    order: 0,
    label: 'Paper Plane',
    note: 'Fresh lemon gives way to bourbon and bitter orange. Amaro Nonino leaves a soft herbal finish.',
    story: 'Sam Ross created the Paper Plane for Chicago’s Violet Hour. The original comes in a coupe. Untitled serves four equal pours over a large cube with a dried lemon wheel.',
  }],
  [chicago, 'Gin Gimlet', 'Gin · crisp & tart', 'Sharp lime and ice-cold gin, softened by powdered sugar.', {
    order: 1,
    label: 'Gin Gimlet',
    note: 'Fresh lime gives this gimlet a sharp edge. A silky texture and a little sweetness give way to a clean gin finish.',
    story: 'Trivoli Tavern skips the syrup and shakes a barspoon of powdered sugar straight into the gin and lime.',
  }],
  [meehan, 'Gimlet', 'Gin · smooth & tangy', 'Sweet lime cordial gives cold gin a concentrated citrus tang.'],
  [chicago, 'Dear Diary', 'Genever · malty & tart', 'A lime sour with malty genever and a grassy hint of tequila.', {
    order: 6,
    label: 'Dear Diary',
    note: 'Genever gives this lime sour a rounded malt flavor. A smaller pour of blanco tequila leaves a fresh, grassy finish.',
    story: 'Billy Helmkamp, co-owner of The Whistler in Chicago, uses more than twice as much genever as tequila in this sour.',
  }],
  [meehan, 'Sidecar', 'Cognac · bright & tart', 'Warm cognac under sharp lemon and sweet orange liqueur.'],
  [meehan, 'White Lady', 'Gin · silky & tart', 'Gin, lemon and orange liqueur under soft egg white foam.'],
  [meehan, 'Pisco Sour', 'Pisco · tangy & silky', 'Fragrant pisco and lime under a froth flecked with bitters.'],
  [meehan, 'Pisco Punch · After Bank Exchange Saloon', 'Pisco · floral & juicy', 'Floral pisco and silky pineapple with a sharp lemon finish.'],
  [chicago, 'The Duke', 'Cognac · nutty & silky', 'Frothy cognac, pistachio and pineapple with a savory edge.'],
  [meehan, 'Ramos Gin Fizz · Imperial Cabinet Saloon', 'Gin · airy & creamy', 'An airy gin fizz with cream, citrus and orange blossom.'],
  [chicago, 'Clover Club', 'Gin · silky & fruity', 'Tart raspberry and lemon in a silky pink gin sour.'],
  [chicago, 'Bumblebird', 'Gin · tangy & herbal', 'A tart blueberry gin sour with honey and fragrant sage.'],
  [chicago, 'Postcards from Japan', 'Shochu & vodka · silky & tart', 'Shochu and vodka with sharp yuzu, silky soursop and cardamom.'],
  [meehan, 'Cocktail Culture · Jim Meehan', 'Vodka · creamy & tangy', 'A silky vodka sour with passion fruit, honey yogurt and vanilla.'],
  [meehan, 'Cosmopolitan · The Odeon', 'Vodka · sharp & fruity', 'Tart cranberry and lime with citrus vodka and orange peel.'],
  [chicago, 'I Want Candy', 'Vodka · sweet & tangy', 'Candy vodka and watermelon with a crackling Pop Rocks rim.'],

  // Floral and herbal sours
  [meehan, 'Aviation', 'Gin · floral & tart', 'A lemony gin sour with cherry and a delicate violet finish.'],
  [meehan, 'Corpse Reviver #2', 'Gin · zesty & herbal', 'Brisk lemon, orange liqueur and gin with a trace of anise.'],
  [meehan, '20th Century · C. A. Tuck', 'Gin · crisp & delicate', 'Lemon and gin with a little Lillet and a hint of chocolate.'],
  [meehan, '21st Century · Pegu Club', 'Tequila · bright & silky', 'Blanco tequila, lemon and white cacao with a touch of anise.'],
  [meehan, 'Last Word', 'Gin · bold & herbal', 'Sharp lime, cherry and gin with a lingering herbal finish.'],
  [chicago, 'Billionaire’s Last Word', 'Gin · herbal & briny', 'A lime and Chartreuse sour with a caviar-filled cherry.'],
  [meehan, 'Champs-Élysées', 'Cognac · tart & herbal', 'Green Chartreuse and bitters spice up a lemony cognac sour.'],
  [chicago, 'Cofressi', 'Rum · tangy & herbal', 'Jamaican rum, lime and grenadine with bittersweet herbs.'],
  [chicago, 'Rhubarbarella', 'Gin · tangy & herbal', 'A tangy gin sour with bitter orange and a snap of rhubarb.', {
    order: 3,
    label: 'Rhubarbarella',
    note: 'Gin and lemon keep it tart. Aperol adds sweet orange, and three dashes of rhubarb bitters give it an herbal edge.',
    story: 'Remedy in Bucktown named this spring cocktail after two favorites, rhubarb and the sci-fi film Barbarella.',
  }],
  [meehan, 'Old Friend · Chef’s Club', 'Gin · bitter & floral', 'A bitter gin and grapefruit sour softened by elderflower.'],

  // Whiskey, citrus and smoke
  [meehan, 'Brown Derby', 'Bourbon · tart & honeyed', 'Fresh grapefruit cuts through mellow bourbon and honey.'],
  [chicago, 'Lone Wolf Sour', 'Bourbon · juicy & tart', 'Mango and passion fruit brighten a lemony bourbon sour.'],
  [meehan, 'Purple Rain · McCrady’s', 'Bourbon · berry & citrus', 'A bourbon sour with berry liqueur, pineapple and Madeira.'],
  [chicago, 'Curtain Call', 'Rye · silky & tart', 'Rich raisin notes from sherry soften a sharp rye sour.'],
  [meehan, 'Cameron’s Kick', 'Whiskey · tart & nutty', 'Scotch and Irish whiskey with tart lemon and soft almond.'],
  [chicago, 'Billy Sunday Penicillin', 'Scotch · smoky & spicy', 'A smoky Scotch sour with ginger, lemon and pineapple honey.'],
  [meehan, 'For Peat’s Sake · PDT', 'Scotch · smoky & green', 'Peaty Scotch and fresh celery with cherry, herbs and anise.'],
  [chicago, 'Amaro Daiquiri', 'Amaro · smoky & tart', 'Two bittersweet amari, sharp lime and a hint of smoke.'],

  // Martinis, vermouth and sherry
  [meehan, 'Martini', 'Gin · dry & clean', 'Cold gin and dry vermouth with lemon oil and an olive.'],
  [meehan, 'Vesper · Ian Fleming', 'Gin & vodka · bold & clean', 'Gin and vodka with floral Lillet and a curl of lemon.'],
  [chicago, 'The Flairhouse Revival', 'Gin · silky & herbal', 'Yellow Chartreuse lends sweet herbs to a lemony gin martini.'],
  [meehan, 'Bamboo · After Louis Eppinger', 'Sherry · nutty & dry', 'Nutty sherry and white vermouth with spice and lemon oil.'],
  [meehan, 'Rose · Chatham Bar', 'Vermouth · soft & fruity', 'White vermouth, dry cherry spirit and a touch of raspberry.'],
  [meehan, 'Peaches and Cream · PDT', 'Vodka · rich & fruity', 'Vodka and peach brandy with the richness of cream sherry.'],
  [meehan, 'Sherry Cobbler', 'Sherry · nutty & fruity', 'Three sherries over pebble ice with berries and orange.'],
  [meehan, 'Torino Torino', 'Vermouth · bittersweet', 'Sweet vermouth and bitter aperitif with a burst of orange.'],
  [meehan, 'El Presidente', 'Rum · silky & mellow', 'Aged rum and white vermouth with dry curaçao and grenadine.'],
  [meehan, 'Martinez', 'Gin · round & sweet', 'Old Tom gin and red vermouth with cherry and orange peel.'],

  // Negronis and bitter aperitifs
  [meehan, 'Negroni · After Caffe Casoni', 'Gin · piney & bitter', 'Piney gin and sweet vermouth with Campari’s orange bite.'],
  [chicago, 'Polka Dot Negroni', 'Gin · earthy & bitter', 'A pale gin Negroni with earthy gentian and a dark cherry.'],
  [meehan, 'East India Negroni · Jim Meehan', 'Rum · rich & bitter', 'Rum and rich sherry soften Campari with dried fruit notes.'],
  [meehan, 'Boulevardier · Erskine Gwynne', 'Rye · spicy & bitter', 'Spicy rye and sweet vermouth mellow the bite of Campari.'],
  [meehan, 'Rosita', 'Tequila · dry & bitter', 'Two vermouths, aged tequila and Campari with fresh orange oil.'],
  [chicago, 'Private Jet to Mexico', 'Tequila · bittersweet', 'Aged tequila and bitter orange with a streak of limoncello.'],
  [meehan, 'Mechuga · Jim Meehan', 'Mezcal · smoky & fruity', 'Smoky mezcal, damson plum and sherry with a scent of clove.'],
  [chicago, 'Bella Ciao', 'Mezcal · smoky & herbal', 'Floral grappa and smoky mezcal with dark coffee and herbs.'],
  [chicago, 'Monkey Gone to Heaven', 'Scotch · earthy & bitter', 'Honeyed herbs soften the earthy bite of Scotch and Cynar.'],
  [chicago, 'Used Book', 'Rye · earthy & fruity', 'Rye, earthy artichoke amaro and a hint of wild strawberry.'],
  [meehan, 'Brown Bomber · PDT', 'Whiskey · dry & earthy', 'Tennessee whiskey and Lillet with gentian and lemon peel.'],
  [chicago, 'Brown and Stirred', 'Rum & bourbon · mellow', 'Aged rum and bourbon with a bitter gentian and orange finish.'],

  // Manhattan variations and dark fruit
  [meehan, 'Manhattan', 'Bourbon · rich & spiced', 'Sweet vermouth and bourbon with bitters and brandied cherries.'],
  [meehan, 'Brooklyn', 'Rye · spicy & fruity', 'Rye and white vermouth with sweet cherry and bitter orange.'],
  [chicago, 'Asshattan', 'Rye · rich & herbal', 'A rye Manhattan with honeyed herbs, cherry and orange peel.'],
  [chicago, 'BRB', 'Rye · juicy & peppery', 'Blackcurrant and spicy rye with a fine mist of black pepper.'],
  [meehan, 'George Washington · PDT', 'Applejack · rich & spiced', 'Applejack and rye with dark cherries and warm allspice.'],
  [meehan, 'Newark · PDT', 'Apple brandy · minty & bitter', 'Apple brandy and cherry with a cool, bitter Fernet finish.'],
  [meehan, 'Blood and Sand', 'Scotch · fruity & smoky', 'Scotch, sweet cherry and orange with a faint smoky finish.'],
  [meehan, 'Bobby Burns', 'Scotch · smooth & herbal', 'Malt Scotch and sweet vermouth with honeyed Bénédictine.'],
  [meehan, 'Hanky Panky · Ada Coleman', 'Gin · bitter & minty', 'Fernet gives gin and sweet vermouth a dark, minty bite.'],
  [meehan, 'Duboudreau Cocktail · PDT', 'Rye · floral & bitter', 'Rye and Dubonnet with elderflower and a cool bite of Fernet.'],
  [meehan, 'Toronto', 'Rye · bold & bitter', 'Dark sugar and Canadian rye with a bracing Fernet finish.'],
  [meehan, 'Sazerac', 'Rye · bold & aromatic', 'Spicy rye, dark sugar and bitters with a trace of absinthe.'],

  // Old Fashioneds and slow sips
  [chicago, 'The Gilt Bar Old Fashioned', 'Rye · spicy & warming', 'Peppery rye with orange peel, dark sugar and brandied cherries.', {
    order: 4,
    label: 'Gilt Bar Old Fashioned',
    note: 'Orange peel comes through first, then the spice of rye and Angostura. Demerara syrup and cherries round it out.',
    story: 'Gilt Bar builds this Old Fashioned in the glass. About twenty stirs chill the rye before the bartender tops it up with fresh ice.',
  }],
  [chicago, 'The Ritz Old Fashioned', 'Bourbon · rich & smooth', 'Rich bourbon and dark sugar, with a hint of orange bitters.', {
    order: 5,
    label: 'Ritz Old Fashioned',
    note: 'Bourbon and Demerara syrup mellow over a single clear cube. Orange bitters give it a citrus lift without a twist of peel.',
  }],
  [chicago, 'John’s Old Fashioned', 'Bourbon · bold & zesty', 'White vermouth softens bold bourbon and citrus bitters.'],
  [meehan, 'Plátanos en Mole Old-Fashioned · Jim Meehan', 'Rum · rich & spicy', 'Dark rum and banana with cocoa bitters and a pinch of chile.'],
  [meehan, 'Japanese Cocktail · Jerry Thomas', 'Cognac · nutty & rich', 'Rich cognac with almond sweetness, bitters and lemon oil.'],
  [meehan, 'Rusty Nail', 'Scotch · honeyed & warm', 'Drambuie brings honey and gentle spice to mellow Scotch.'],
  [meehan, 'Mint Julep', 'Bourbon · strong & minty', 'Bold bourbon and fresh mint over a mound of pebble ice.'],
  [meehan, 'Stinger', 'Cognac · cool & minty', 'Rich cognac with a cool, lingering crème de menthe finish.'],
  [meehan, 'Absinthe Drip', 'Absinthe · cool & herbal', 'Cold water and sugar soften the deep anise of absinthe.'],

  // Cream, coffee and warm finishes
  [meehan, 'Grasshopper · Ice cream', 'Mint liqueur · cool & creamy', 'Vanilla ice cream blended with mint and white cacao liqueurs.'],
  [meehan, 'Coffee Cocktail', 'Cognac · rich & silky', 'Velvety cognac and port with nutmeg. No coffee in the glass.'],
  [meehan, 'Café Arroz · Jim Meehan', 'Tequila · creamy & spiced', 'Cinnamon horchata, aged tequila and dark coffee liqueur.'],
  [chicago, 'Beatrix Espresso Martini', 'Vodka · roasty & silky', 'Bold espresso, vanilla from Licor 43 and a silky cap of foam.', {
    order: 7,
    label: 'Espresso Martini',
    note: 'Espresso and coffee liqueur give this vodka martini a deep roast flavor. Licor 43 leaves a hint of vanilla.',
    story: 'Beatrix uses its own Chicago-roasted Voyager espresso. The hints of chocolate and almond come from the coffee itself.',
  }],
  [meehan, 'Irish Coffee · Joe Sheridan', 'Whiskey · hot & creamy', 'Hot coffee and Irish whiskey under cool whipped cream.'],
  [meehan, 'Hot Whiskey', 'Whiskey · warm & spiced', 'Honey and hot Irish whiskey with a clove-studded lemon.'],
  [chicago, 'Hot Buttered Tequila', 'Tequila · warm & nutty', 'Warm aged tequila with nutty brown butter and cinnamon.'],
];

// Full titles carry the variant even when two order cards share a name
// and page. IDs belong to the installation that assigned them.
const key = (book: string, title: string) => `${book}\n${title}`;
const tastings = new Map(
  flight.map(([book, title, short, menu, original], rank) => [
    key(book, title),
    { short, menu, original, rank },
  ]),
);

function tastingFor(drink: BookDrink) {
  const book = drink.source_book || drink.order_card?.book;
  if (!book || drink.side !== 'bar') return;
  return tastings.get(key(book, drink.name));
}

function legacyShort(drink: BookDrink) {
  const base = drink.base === 'low' ? '' : drink.base;
  const spirit = base && base[0].toUpperCase() + base.slice(1);
  return [spirit, drink.tastes?.slice(0, 2).join(' & ')].filter(Boolean).join(' · ');
}

// Call on the authenticated menu only. A stripped guest special has no
// source or order card and must never regain private copy from its ID.
export function flightCopy(drink: BookDrink): FlightCopy {
  const card = drink.order_card;
  const tasting = tastingFor(drink);
  const original = tasting?.original;
  const [title, ...credit] = tasting ? drink.name.split(' · ') : [drink.name];
  const label = original?.label || card?.name || title;
  const attribution = card?.by || credit.join(' · ') || drink.source_bar || drink.source_book || '';
  // On a handful of cards the byline is a variant or a full venue description.
  const by = attribution === 'Simple syrup' || attribution === 'Ice cream' ? (drink.source_book || attribution)
    : attribution === 'Book' ? 'Meehan’s · Book version'
    : attribution === 'Martini’s vermouth production facilities (served on a tour)' ? 'Martini vermouth tour'
    : attribution;
  const story = original?.story || card?.story;

  // Moneygun permits gin in place of cognac. Read the actual pour, not
  // the possible alternative attached to the catalog ingredient.
  if (
    tasting && drink.name === 'French 75' && (drink.source_book || card?.book) === chicago &&
    (drink.base === 'gin' || drink.ingredients?.some(line => line.name === 'Gin'))
  ) {
    return {
      label, by, story,
      short: 'Gin · honeyed & fizzy',
      menu: 'Sparkling wine, gin and lemon with honey and orange peel.',
      note: 'Gin brings out the fresh lemon in this sparkling sour. Honey and orange peel soften the finish.',
    };
  }

  return {
    label,
    by,
    short: tasting?.short || legacyShort(drink),
    menu: tasting?.menu || drink.blurb || card?.note || '',
    note: original?.note || card?.note || drink.blurb || tasting?.menu || '',
    story,
  };
}

export function sortFlight(drinks: BookDrink[]): BookDrink[] {
  const rows = drinks.map(drink => ({ drink, tasting: tastingFor(drink) }));
  const originalOnly = rows.every(row => row.tasting?.original);
  const rank = ({ tasting }: (typeof rows)[number]) =>
    (originalOnly ? tasting?.original?.order : tasting?.rank) ?? flight.length;
  // Array.sort is stable. Equal variants and unrecognized recipes retain
  // their input order, and the caller keeps the original selection objects.
  return rows.sort((a, b) => rank(a) - rank(b)).map(row => row.drink);
}
