const fs = require("fs");
const path = require("path");

// Read the SVG file from zone.svg in the same directory
const svgContent = fs.readFileSync(
  path.join(__dirname, "zone.svg"),
  "utf8"
);

// Function to extract size from SVG content
function extractSvgSize(svgContent) {
  // Try to get from viewBox attribute first
  const viewBoxMatch = svgContent.match(/viewBox="([^"]+)"/);
  if (viewBoxMatch) {
    const viewBoxValues = viewBoxMatch[1].split(/\s+/).map(parseFloat);
    if (viewBoxValues.length === 4) {
      // viewBox format: "x y width height"
      return [viewBoxValues[2], viewBoxValues[3]];
    }
  }
  
  // Fallback to width and height attributes
  const widthMatch = svgContent.match(/width="([^"]+)"/);
  const heightMatch = svgContent.match(/height="([^"]+)"/);
  
  if (widthMatch && heightMatch) {
    const width = parseFloat(widthMatch[1]);
    const height = parseFloat(heightMatch[1]);
    return [width, height];
  }
  
  // Default fallback
  console.warn("Warning: Could not extract SVG size, using default 1025x800");
  return [1025, 800];
}

// Extract size from SVG
const svgSize = extractSvgSize(svgContent);

// Function to check if seat file exists for a section
function hasSeatFile(sectionId) {
  const seatsPath = path.join(__dirname, "seats", `${sectionId}.json`);
  return fs.existsSync(seatsPath);
}

// Function to get quota from seats folder
function getQuotaFromSeats(sectionId) {
  const seatsPath = path.join(__dirname, "seats", `${sectionId}.json`);
  
  // Check if seats file exists
  if (fs.existsSync(seatsPath)) {
    try {
      const seatsData = JSON.parse(fs.readFileSync(seatsPath, "utf8"));
      if (seatsData.seats && Array.isArray(seatsData.seats)) {
        return seatsData.seats.length;
      }
    } catch (error) {
      console.warn(`Warning: Could not read seats for ${sectionId}:`, error.message);
    }
  }
  
  // Return default quota if seats file doesn't exist
  return null;
}

// Function to parse polygon points string into array
function parsePoints(pointsStr) {
  return pointsStr
    .trim()
    .split(/\s+/)
    .map(Number);
}

// Function to convert rect to points array
function rectToPoints(x, y, width, height) {
  return [
    x, y,
    x + width, y,
    x + width, y + height,
    x, y + height,
    x, y,
    x, y
  ];
}

// Function to extract fill color from style attribute
function extractColor(style) {
  const match = style.match(/fill:\s*([^;]+)/);
  if (match) {
    const color = match[1].trim();
    // Convert to RGBA format if needed
    if (color === "#39b54a") {
      return "#39b54ac0"; // with opacity
    }
    return color;
  }
  return "#39b54ac0";
}

// Function to generate Vietnamese name from ID
function generateName(id) {
  // VVIP sections
  if (id.startsWith("VVIP")) {
    return `Khu vực ${id}`;
  }
  
  // Parse the ID pattern (e.g., A4-T1, B8-T2, C, D)
  const matchWithFloor = id.match(/^([A-Z])(\d+)?-T(\d+)$/);
  if (matchWithFloor) {
    const section = matchWithFloor[1];
    const number = matchWithFloor[2];
    const floor = matchWithFloor[3];
    return `Khán đài ${section}${number} - Tầng ${floor}`;
  }
  
  // B sections without floor (e.g., B1, B2, B3)
  const bMatch = id.match(/^B(\d+)$/);
  if (bMatch) {
    return `Khán đài ${id}`;
  }
  
  // Single letter sections (C, D)
  if (/^[A-Z]$/.test(id)) {
    return `Khán đài ${id}`;
  }
  
  return `Khán đài ${id}`;
}

// Function to extract gate number from ID
function extractGate(id) {
  // For A sections, use the number (A1 -> gate 1, A2 -> gate 2, etc.)
  const aMatch = id.match(/^A(\d+)/);
  if (aMatch) {
    return aMatch[1];
  }
  
  // For B sections, use the number (B1 -> gate 1, etc.)
  const bMatch = id.match(/^B(\d+)/);
  if (bMatch) {
    return bMatch[1];
  }
  
  // For VVIP sections
  if (id.startsWith("VVIP")) {
    return "VIP";
  }
  
  // For C section
  if (id === "C") {
    return "6";
  }
  
  // For D section
  if (id === "D") {
    return "16";
  }
  
  return "1";
}

// Function to determine floor from ID
function extractFloor(id) {
  const match = id.match(/-T(\d+)$/);
  return match ? parseInt(match[1]) : 1;
}

// Function to determine quota based on section
function getQuota(id) {
  // VVIP sections have smaller capacity
  // if (id.startsWith("VVIP")) {
  //   return 100;
  // }
  
  // // A sections
  // if (id.startsWith("A1") || id.startsWith("A2")) {
  //   return 2000;
  // }
  // if (id.startsWith("A3") || id.startsWith("A4") || id.startsWith("A5") || id.startsWith("A6")) {
  //   return 1500;
  // }
  
  // B sections
  if (id.startsWith("B1")) {
    return 167;
  }
  if (id.startsWith("B2")) {
    return 440;
  }
  if (id.startsWith("B3")) {
    return 850;
  }
  if (id.startsWith("B4")) {
    return 440;
  }
  if (id.startsWith("B5")) {
    return 166;
  }
  
  // if (id === "C" || id === "D") {
  //   return 2000;
  // }
  
  return 1500;
}

// Function to determine price based on section
function getPrice(id) {
  // VVIP sections have higher prices
  if (id.startsWith("VVIP-A")) {
    return 500000;
  }
  if (id.startsWith("VVIP-B") || id.startsWith("VVIP-C")) {
    return 120000;
  }
  
  // A sections
  if (id.startsWith("A1-T1") || id.startsWith("A2-T1") || id.startsWith("A3-T1") || id.startsWith("A4-T1")) {
    return 68000;
  }
  if (id.startsWith("A5-T1") || id.startsWith("A6-T1") || id.startsWith("A1-T2") || id.startsWith("A2-T2") || 
    id.startsWith("A3-T2") || id.startsWith("A4-T2") || id.startsWith("A5-T2") || id.startsWith("A6-T2")) {
    return 30000;
  }

  // B sections
  if (id.startsWith("B1") || id.startsWith("B2") || id.startsWith("B3") || id.startsWith("B4") || id.startsWith("B5")) {
    return 20000;
  }
  
  // // B sections
  // if (id.startsWith("B3")) {
  //   return 60000;
  // }
  // if (id.startsWith("B")) {
  //   return 50000;
  // }
  
  return 50000;
}

// Parse SVG and extract polygons and rectangles
const polygonRegex = /<polygon\s+[^>]*data-name="([^"]+)"[^>]*points="([^"]+)"[^>]*style="([^"]+)"[^>]*\/?>/g;
const rectRegex = /<rect\s+[^>]*data-name="([^"]+)"[^>]*x="([^"]+)"[^>]*y="([^"]+)"[^>]*width="([^"]+)"[^>]*height="([^"]+)"[^>]*style="([^"]+)"[^>]*\/?>/g;
const layout = [];

// Helper function to process each shape
function processShape(id, points, style) {
  const color = extractColor(style);
  const name = generateName(id);
  const gate = extractGate(id);
  const floor = extractFloor(id);
  
  // Try to get quota from seats folder first, fallback to default
  let quota = getQuotaFromSeats(id);
  if (quota === null) {
    quota = getQuota(id);
  }
  
  const price = getPrice(id);
  
  // Check if seat file exists for this category
  const hasSeat = hasSeatFile(id);
  
  // Build product object
  const product = {
    name: id,
    image: "phu-dong-fc-logo.png",
    gate: gate,
    floor: floor,
    quota: quota,
    price: price
  };
  
  // Add seat property if seat file exists
  if (hasSeat) {
    product.seat = true;
  }
  
  // Build layout item
  const layoutItem = {
    id: id,
    name: name,
    points: points,
    style: {
      color: color
    },
    categories: [
      {
        id: id,
        product: product
      }
    ]
  };
  
  // Add file field to layout item if seat file exists
  if (hasSeat) {
    layoutItem.file = `${id}.json`;
  }
  
  layout.push(layoutItem);
}

// Extract polygons
let match;
while ((match = polygonRegex.exec(svgContent)) !== null) {
  const id = match[1];
  const pointsStr = match[2];
  const style = match[3];
  
  const points = parsePoints(pointsStr);
  processShape(id, points, style);
}

// Extract rectangles
while ((match = rectRegex.exec(svgContent)) !== null) {
  const id = match[1];
  const x = parseFloat(match[2]);
  const y = parseFloat(match[3]);
  const width = parseFloat(match[4]);
  const height = parseFloat(match[5]);
  const style = match[6];
  
  const points = rectToPoints(x, y, width, height);
  processShape(id, points, style);
}

// Create the complete index.json structure
const indexData = {
  name: "Sân vận động Ninh Bình",
  identifier: "SVDNB",
  size: svgSize,
  style: {
    color: "#ffffff",
    image: "layout.png",
    size: svgSize,
    xy: [0, 0]
  },
  layout: layout
};

// Create result folder if it doesn't exist
const resultDir = path.join(__dirname, "result");
if (!fs.existsSync(resultDir)) {
  fs.mkdirSync(resultDir, { recursive: true });
}

// Copy seat files to result folder
let copiedSeatsCount = 0;
console.log("\nCopying seat files to result folder:");
layout.forEach(section => {
  if (section.file) {
    const sourceFile = path.join(__dirname, "seats", section.file);
    const destFile = path.join(resultDir, section.file);
    
    if (fs.existsSync(sourceFile)) {
      try {
        fs.copyFileSync(sourceFile, destFile);
        console.log(`  ✓ Copied ${section.file}`);
        copiedSeatsCount++;
      } catch (error) {
        console.error(`  ✗ Failed to copy ${section.file}: ${error.message}`);
      }
    }
  }
});

// Write to index.json in result folder
const outputPath = path.join(resultDir, "index.json");
fs.writeFileSync(outputPath, JSON.stringify(indexData, null, 2));

console.log(`\n✓ Generated index.json with ${layout.length} sections`);
console.log(`✓ SVG size extracted: ${svgSize[0]} × ${svgSize[1]}`);
console.log(`✓ Copied ${copiedSeatsCount} seat files to result folder`);
console.log(`✓ File saved to: ${outputPath}`);

// Log sections with actual seat counts
console.log("\nSections with seat data:");
layout.forEach(section => {
  const product = section.categories[0].product;
  if (product.seat) {
    console.log(`  - ${section.id}: ${product.quota} seats (file: ${section.file})`);
  }
});

