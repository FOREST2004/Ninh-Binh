const data = require("./seats.json");
const fs = require("fs");
// https://www.utilities-online.info/xmltojson

var groups = data.svg.g.g[1].g;

const truncate = (a) => Math.round(a * 100) / 100;

const defaultCategory = {
  id: "D",
  available: {
    size: [50, 50],
    style: {
      color: "#6c983f",
      image: "seat.png",
    },
  },
  reserved: {
    size: [50, 50],
    style: {
      color: "#818181",
      image: "seat-reserved.png",
    },
  },
  blocked: {
    size: [50, 50],
    style: {
      color: "#818181",
      image: "seat-reserved.png",
    },
  },
  selected: {
    size: [50, 50],
    style: {
      color: "#f2791c",
      image: "seat-selected.png",
    },
  },
};

for (var group of groups) {
  var groupName = group["_data-name"];
  //console.log(groupName)
  //console.log(group)
  //
  //
  var seats = [];

  var seatData = {
    zoneId: groupName,
    categories: [defaultCategory],
    seats,
  };

  var maxx = -1e10;
  var maxy = -1e10;
  var minx = 1e10;
  var miny = 1e10;
  var r = 0;

  for (let circles of group.g) {
    var subName = circles["_data-name"];
    var step = 1;
    var match = subName.match(/_step(\d+)/);
    if (match) {
      step = Number(match[1]);
    }
    //console.log(circles)
    if (!circles.circle) continue;
    var useNames = new Set([]);
    var len = circles.circle.length;
    var count = 0;
    var name = "";
    var revert = false;
    var indexes = [];
    for (var i = 0; i < len; i++) {
      if (circles.circle[i]["_data-name"]) {
        count++;
        if (!name && i == 0) {
          name = circles.circle[i]["_data-name"];
        } else if (!name && i == len - 1) {
          name = circles.circle[i]["-data-name"];
          revert = true;
        }
      }
      indexes.push(i);
    }
    if (count == len) {
      useNames = new Set(indexes);
    }
    if (count > 1 && count < len) {
      console.log("error, duplicate", JSON.stringify(circles));
      exit();
    }
    if (!name) {
      console.log("no name found");
      continue;
    }

    if (revert) {
      indexes = indexes.reverse();
    }

    console.log("name", groupName, name);
    var num = Number(name.match(/\d+$/)[0]);
    var base = name.replace(num, "");
    indexes.forEach((i, index) => {
      var circle = circles.circle[i];
      var name1 = useNames[i]
        ? circle["_data-name"]
        : base + (num + index * step);
      //console.log(name1)
      var x = Number(circle["_cx"]);
      var y = Number(circle["_cy"]);
      if (r == 0) {
        r = Number(circle["_r"]);
      }
      if (x > maxx) maxx = x;
      if (x < minx) minx = x;
      if (y > maxy) maxy = y;
      if (y < miny) miny = y;
      seats.push({
        p: [x, y, 0],
        id: `${groupName}_${name1}`,
        name: name1,
        category: groupName,
        row: base,
        col: String(num + index * step),
      });
    });
  }

  var width = maxx - minx + 2 * r;
  var height = maxy - miny + 2 * r;
  var deltax = truncate(minx - width * 0.02);
  var deltay = truncate(miny - height * 0.02);
  width = truncate(width * 1.04);
  height = truncate(height * 1.04);

  for (var seat of seats) {
    seat.p[0] = truncate(seat.p[0] - deltax);
    seat.p[1] = truncate(seat.p[1] - deltay);
  }
  for (var cat of Object.values(defaultCategory)) {
    if (cat["size"]) {
      cat["size"] = [2 * r, 2 * r];
    }
  }
  defaultCategory["id"] = groupName;
  seatData["size"] = [width, height];
  seatData['offset'] = [deltax, deltay]

  fs.writeFileSync(
    `./seats/${groupName}.json`,
    JSON.stringify(seatData, null, 2)
  );
  //console.log(JSON.stringify(seatData, null, 2))
  //break;
}
