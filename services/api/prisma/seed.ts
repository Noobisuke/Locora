import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import "dotenv/config";

const prisma = new PrismaClient();

// Product photos are real, free-to-use (CC0) stock photos hosted by StockSnap.io.
// https://stocksnap.io/license (no attribution required, free for commercial use).
const photo = (id: string) => `https://cdn.stocksnap.io/img-thumbs/960w/${id}.jpg`;

type Item = { cat: string; name: string; photo: string; price: number; was?: number; stock: number; desc: string; feat?: boolean };
const CATALOG: Item[] = [
  // Grocery
  { cat: "grocery", name: "Basmati Rice 1kg", photo: "rice-bowl_CCBWIQCNEJ", price: 120, was: 140, stock: 50, feat: true, desc: "Long-grain aged basmati. Fluffy, aromatic rice for everyday meals and biryani." },
  { cat: "grocery", name: "Assam Tea 250g", photo: "tea-herbaltea_UASWOBMBJ0", price: 90, stock: 30, desc: "Strong, malty CTC tea leaves. Makes a proper cup of masala chai." },
  { cat: "grocery", name: "Wild Forest Honey 500g", photo: "flatlay-honey_SCRJFFD2TZ", price: 250, stock: 0, desc: "Raw, unprocessed honey collected from forest hives." },
  { cat: "grocery", name: "Fresh Cow Milk 1L", photo: "milk-jar_XKGTU3EST0", price: 62, stock: 40, desc: "Pasteurised full-cream milk, delivered fresh from the local dairy." },
  { cat: "grocery", name: "Whole Wheat Atta 5kg", photo: "golden-wheat_B3J8SLCL6Y", price: 245, was: 270, stock: 35, desc: "Stone-ground whole wheat flour for soft rotis and parathas." },
  { cat: "grocery", name: "Mixed Dry Fruits 500g", photo: "pistachios-bowl_PMJMYISICX", price: 520, was: 600, stock: 20, feat: true, desc: "Almonds, cashews, raisins and pistachios in one festive-ready pack." },
  { cat: "grocery", name: "Farm Fresh Eggs (12)", photo: "eggs-basket_T497TDUZKU", price: 96, stock: 3, desc: "A dozen farm eggs, collected daily." },
  { cat: "grocery", name: "Desi Ghee 500ml", photo: "cooking-ingredients_X5CYVCDCDD", price: 360, was: 399, stock: 25, desc: "Traditional slow-cooked ghee with a rich aroma." },
  // Fashion
  { cat: "fashion", name: "Men's Cotton T-Shirt", photo: "shirt-tshirt_PLFB4I53U4", price: 499, was: 799, stock: 60, feat: true, desc: "Soft 100% cotton crew-neck tee. Breathable and easy to wash." },
  { cat: "fashion", name: "Women's Printed Kurti", photo: "woman-traditional_UE4PDNKNCS", price: 899, was: 1299, stock: 25, desc: "Lightweight printed kurti, a comfortable fit for daily wear." },
  { cat: "fashion", name: "Slim Fit Blue Jeans", photo: "blue-jeans_UNVCFEO2HD", price: 1199, was: 1799, stock: 40, desc: "Stretch denim in a modern slim fit with a classic wash." },
  { cat: "fashion", name: "Running Sneakers", photo: "sneakers-lights_T2K6CXYMQ4", price: 1799, was: 2499, stock: 18, feat: true, desc: "Cushioned, lightweight sneakers for running and the gym." },
  { cat: "fashion", name: "Classic Leather Handbag", photo: "handbag-leather_Z9ESJO45V5", price: 1499, was: 1999, stock: 14, desc: "Roomy faux-leather handbag with a zip pocket and sturdy straps." },
  { cat: "fashion", name: "Cotton Baseball Cap", photo: "man-sitting_9W4DTK6HAD", price: 299, stock: 70, desc: "Adjustable cotton cap with a curved brim." },
  { cat: "fashion", name: "Aviator Sunglasses", photo: "sunglasses-watch_MCT2ZQMPVF", price: 699, was: 999, stock: 30, desc: "UV-protected lenses in a lightweight metal frame." },
  { cat: "fashion", name: "Woolen Winter Scarf", photo: "blue-scarf_8EWVXLRYFG", price: 399, stock: 5, desc: "Warm, soft woolen scarf for the Punjab winter." },
  // Electronics
  { cat: "electronics", name: "Wireless Earbuds", photo: "headphones-earbuds_DTPML21WLD", price: 1499, was: 2999, stock: 45, feat: true, desc: "Bluetooth 5.3 earbuds with a charging case and up to 24 hours of playtime." },
  { cat: "electronics", name: "20W Fast Charger", photo: "usb-cord_TTBFURTXUE", price: 799, was: 1199, stock: 80, desc: "Compact fast charger with USB-C output. Works with most phones." },
  { cat: "electronics", name: "Smart Watch", photo: "apple-watch_6EMBFCXU0J", price: 2499, was: 3999, stock: 22, feat: true, desc: "AMOLED display, heart-rate and sleep tracking, 7-day battery." },
  { cat: "electronics", name: "Bluetooth Speaker", photo: "music-speaker_HR6N4GPCRQ", price: 1299, was: 1999, stock: 30, desc: "Portable speaker with deep bass and a splash-proof body." },
  { cat: "electronics", name: "Power Bank 20000mAh", photo: "powerbank-battery_LPUWSQBPGV", price: 1699, was: 2199, stock: 28, desc: "High-capacity power bank with dual USB output." },
  { cat: "electronics", name: "Wireless Mouse", photo: "mouse-laptop_FLR8CB5IUO", price: 499, was: 799, stock: 70, desc: "Silent-click wireless mouse with a USB nano receiver." },
  { cat: "electronics", name: "LED Desk Lamp", photo: "black-lamp_G8H5ZG3PAN", price: 899, was: 1299, stock: 4, desc: "Dimmable LED lamp with three colour temperatures." },
  { cat: "electronics", name: "Mechanical Keyboard", photo: "keyboard-keys_9EJ2TLEMN1", price: 2199, was: 2999, stock: 15, desc: "Compact mechanical keyboard with tactile switches." },
  // Home & Kitchen
  { cat: "home-kitchen", name: "Non-stick Frying Pan", photo: "fryingpan-food_DFZV36VZW4", price: 799, was: 1199, stock: 35, feat: true, desc: "26cm non-stick pan with a cool-touch handle, induction friendly." },
  { cat: "home-kitchen", name: "Insulated Steel Bottle 1L", photo: "table-office_I95LOVPU3G", price: 599, was: 899, stock: 50, desc: "Keeps drinks cold for 24 hours and hot for 12." },
  { cat: "home-kitchen", name: "Cotton Bedsheet Set", photo: "bed-sheets_9DRJGBVAEP", price: 999, was: 1599, stock: 20, desc: "Double bedsheet with two pillow covers, soft 180 TC cotton." },
  { cat: "home-kitchen", name: "Ceramic Dinner Set", photo: "plates-utensils_J4BK70M8TO", price: 1899, was: 2599, stock: 12, desc: "18-piece dinner set, microwave and dishwasher safe." },
  { cat: "home-kitchen", name: "Electric Kettle 1.5L", photo: "kitchen-teapot_ND9JSEK2QN", price: 899, was: 1299, stock: 33, feat: true, desc: "Stainless steel kettle with auto shut-off and boil-dry protection." },
  { cat: "home-kitchen", name: "Indoor Money Plant", photo: "potted-plant_03RGWASUK1", price: 249, stock: 60, desc: "Easy-care money plant in a ceramic pot." },
  { cat: "home-kitchen", name: "Scented Candle Set", photo: "burning-candle_DYFPZ3PKAY", price: 349, was: 499, stock: 45, desc: "Set of 3 soy-wax candles in lavender, vanilla and jasmine." },
  { cat: "home-kitchen", name: "Wooden Wall Clock", photo: "wood-clock_3MWS0SGW7W", price: 699, stock: 8, desc: "Silent-sweep wall clock with a solid wood frame." },
  // Beauty
  { cat: "beauty", name: "Vitamin C Face Serum", photo: "beauty-skincare_BSXHIPGGHI", price: 549, was: 799, stock: 40, feat: true, desc: "Brightening serum with 10% vitamin C for an even skin tone." },
  { cat: "beauty", name: "Aloe Vera Gel 200g", photo: "green-plant_LYDITCJPUC", price: 199, stock: 70, desc: "Soothing multi-purpose gel for skin and hair." },
  { cat: "beauty", name: "Matte Lipstick", photo: "woman-holding_ZOMSALDQ4H", price: 349, was: 499, stock: 55, desc: "Long-wear matte lipstick in a rich, smudge-resistant formula." },
  { cat: "beauty", name: "Nourishing Hair Oil 200ml", photo: "essentialoil-cosmeticoil_YWGBUF1QKI", price: 229, stock: 48, desc: "Light herbal hair oil that strengthens and adds shine." },
  { cat: "beauty", name: "Sunscreen SPF 50", photo: "woman-skin_QC6BAJ1KRM", price: 399, was: 549, stock: 38, desc: "Lightweight, non-greasy broad-spectrum sun protection." },
  { cat: "beauty", name: "Rose Water Toner", photo: "flower-stilllife_NOGS76N22K", price: 249, stock: 30, desc: "Refreshing alcohol-free toner made with natural rose water." },
  { cat: "beauty", name: "Beard Grooming Kit", photo: "scissors-comb_A5M4RVGZKE", price: 699, was: 999, stock: 18, desc: "Beard oil, balm, comb and scissors in a gift box." },
  { cat: "beauty", name: "Floral Perfume 50ml", photo: "perfume-bottle_0BZ1W3NNQK", price: 1199, was: 1799, stock: 22, feat: true, desc: "Long-lasting floral fragrance with a soft musk base." },
  // Books & Stationery
  { cat: "books-stationery", name: "Ruled Notebooks (Pack of 5)", photo: "pastel-notebook_RVSCT8QOS1", price: 250, stock: 80, desc: "A5 ruled notebooks with 160 pages each." },
  { cat: "books-stationery", name: "Gel Pen Set (10)", photo: "colorful-markers_S4IARJ9VLP", price: 149, stock: 100, desc: "Smooth-writing gel pens in assorted colours." },
  { cat: "books-stationery", name: "Self-Help Bestseller Paperback", photo: "coffee-cappuccino_XDUMGWPQMS", price: 399, was: 599, stock: 26, desc: "A popular paperback on building better habits." },
  { cat: "books-stationery", name: "Scientific Calculator", photo: "calculator-numbers_QXPCJWO3RW", price: 899, was: 1199, stock: 25, feat: true, desc: "240-function calculator approved for school and college exams." },
  { cat: "books-stationery", name: "A4 Sketch Pad", photo: "sketch-drawing_XDMB0IC7TX", price: 180, stock: 45, desc: "40 sheets of thick, acid-free drawing paper." },
  { cat: "books-stationery", name: "Desk Organiser", photo: "desk-phone_EXICURVOSX", price: 449, was: 699, stock: 20, desc: "Multi-compartment organiser for pens, notes and a phone." },
  { cat: "books-stationery", name: "Colour Pencil Set (48)", photo: "pencil-coloredpencils_CK4XY4WEGD", price: 329, was: 449, stock: 60, desc: "Vibrant, smooth colour pencils in a tin case." },
  { cat: "books-stationery", name: "School Backpack", photo: "hands-backpack_PGVWO7IJWP", price: 899, was: 1399, stock: 28, desc: "Water-resistant backpack with a padded laptop sleeve." },
];

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed in production");

  const catNames = ["Grocery", "Fashion", "Electronics", "Home & Kitchen", "Beauty", "Books & Stationery"];
  for (const name of catNames) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    await prisma.category.upsert({ where: { slug }, update: {}, create: { name, slug } });
  }

  // First admin account. Leave SEED_ADMIN_* unset to skip creating an admin.
  const email = process.env.SEED_ADMIN_EMAIL, pw = process.env.SEED_ADMIN_PASSWORD;
  if (email && pw) {
    await prisma.user.upsert({
      where: { email }, update: { emailVerifiedAt: new Date() },
      create: { name: "Locora Admin", email, passwordHash: await bcrypt.hash(pw, 12), role: "ADMIN", emailVerifiedAt: new Date() },
    });
  }

  // Store account that owns the catalogue below. Set SEED_STORE_PASSWORD in .env, or a random one is
  // generated and printed once when the account is first created.
  const storeEmail = process.env.SEED_STORE_EMAIL ?? "store@locora.shop";
  let storePassword = process.env.SEED_STORE_PASSWORD;
  const existingSeller = await prisma.user.findUnique({ where: { email: storeEmail } });
  let generatedPassword: string | undefined;
  if (!storePassword && !existingSeller) {
    storePassword = crypto.randomBytes(12).toString("base64url");
    generatedPassword = storePassword;
  }
  const seller = await prisma.user.upsert({
    where: { email: storeEmail },
    update: { name: "Locora Store", role: "SELLER", emailVerifiedAt: new Date(), ...(storePassword ? { passwordHash: await bcrypt.hash(storePassword, 12) } : {}) },
    create: { name: "Locora Store", email: storeEmail, role: "SELLER", passwordHash: await bcrypt.hash(storePassword!, 12), emailVerifiedAt: new Date() },
  });
  if (generatedPassword) console.log(`Store account created: ${storeEmail} / ${generatedPassword}`);
  const storeData = {
    name: "Locora Store",
    contactPhone: process.env.SEED_STORE_PHONE ?? "9876543210",
    address: "Ludhiana, Punjab",
    serviceArea: "Ludhiana",
    description: "Everyday essentials across grocery, fashion, electronics, home, beauty and books, delivered to your door.",
  };
  let store = await prisma.store.findFirst({ where: { ownerId: seller.id } });
  if (!store) store = await prisma.store.create({ data: { ownerId: seller.id, ...storeData } });
  else store = await prisma.store.update({ where: { id: store.id }, data: storeData });

  // Catalogue: 8 products per category. Safe to re-run: existing products are updated, never duplicated.
  const cats = await prisma.category.findMany();
  const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
  for (const p of CATALOG) {
    const data = {
      categoryId: catId[p.cat], description: p.desc, pricePaise: p.price * 100,
      originalPricePaise: p.was ? p.was * 100 : null, isFeatured: !!p.feat, isActive: true,
    };
    const existing = await prisma.product.findFirst({ where: { storeId: store.id, name: p.name } });
    const product = existing
      ? await prisma.product.update({ where: { id: existing.id }, data }) // stock is left untouched
      : await prisma.product.create({ data: { ...data, storeId: store.id, name: p.name, stock: p.stock } });
    const url = photo(p.photo);
    const primary = await prisma.productImage.findFirst({
      where: { productId: product.id },
      orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
    });
    if (!primary) {
      await prisma.productImage.create({ data: { productId: product.id, url, isPrimary: true, sortOrder: 0 } });
    } else if (primary.url !== url) {
      await prisma.productImage.update({ where: { id: primary.id }, data: { url } });
    }
  }
  console.log(`Catalogue ready: ${CATALOG.length} products.`);
  console.log("Seed complete.");
}
main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
