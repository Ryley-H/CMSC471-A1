let allData = [];
const options = ["crimeCount", "arrestRate"];
const t = 1000;

let xVar = "crimeCount";
let yVar = "arrestRate";
let sizeVar = "crimeCount";
let targetYear = 2023;
let xScale, yScale, sizeScale, colorScale;
const labels = { crimeCount: "Crime Count", arrestRate: "Arrest Rate" };
let crimes = [];
let selectedCrime = null;

const margin = { top: 80, right: 250, bottom: 60, left: 100 };
const width = 1000 - margin.left - margin.right;
const height = 800 - margin.top - margin.bottom;

const svg = d3
  .select("#vis")
  .append("svg")
  .attr("width", width + margin.left + margin.right)
  .attr("height", height + margin.top + margin.bottom)
  .append("g")
  .attr("transform", `translate(${margin.left},${margin.top})`);

function init() {
  d3.csv("data/chi_crimes.csv", function (d) {
    return {
      crime: d["Primary Type"],
      year: +d.Year,
      arrest: d.Arrest === "true" ? 1 : 0,
    };
  })
    .then((data) => {
      const grouped = d3.group(
        data,
        (d) => d.crime,
        (d) => d.year
      );

      allData = [];
      grouped.forEach((years, crime) => {
        years.forEach((rows, year) => {
          allData.push({
            crime: crime,
            year: year,
            crimeCount: rows.length,
            arrestRate: d3.mean(rows, (d) => d.arrest),
          });
        });
      });

      crimes = [...new Set(allData.map((d) => d.crime))].sort();
      colorScale = d3.scaleOrdinal(crimes, d3.schemeTableau10);

      setupSelector();
      updateAxes();
      updateVis();
      addLegend();

      const zoom = d3
        .zoom()
        .scaleExtent([1, 8])
        .on("zoom", function (event) {
          svg.attr(
            "transform",
            `translate(${margin.left},${margin.top}) ${event.transform}`
          );
        });

      d3.select("#vis svg").call(zoom);
    })
    .catch((error) => console.error("Error loading data:", error));
}

window.addEventListener("load", init);

function setupSelector() {
  const years = [2023, 2024, 2025, 2026];
  targetYear = 2023;

  const slider = d3
    .sliderHorizontal()
    .min(d3.min(years))
    .max(d3.max(years))
    .step(1)
    .width(500)
    .displayValue(true)
    .tickValues(years)
    .tickFormat(d3.format("d"))
    .on("onchange", (val) => {
      targetYear = +val;
      d3.select("#yearDisplay").text(val);
      updateVis();
    });

  d3.select("#slider")
    .append("svg")
    .attr("width", 600)
    .attr("height", 100)
    .append("g")
    .attr("transform", "translate(50,30)")
    .call(slider);

  d3.selectAll(".variable")
    .each(function () {
      d3.select(this)
        .selectAll("myOptions")
        .data(options)
        .enter()
        .append("option")
        .text((d) => labels[d])
        .attr("value", (d) => d);
    })
    .on("change", function (event) {
      if (this.id === "xVariable") xVar = this.value;
      else if (this.id === "yVariable") yVar = this.value;
      else if (this.id === "sizeVariable") sizeVar = this.value;
      updateAxes();
      updateVis();
    });

  d3.select("#xVariable").property("value", xVar);
  d3.select("#yVariable").property("value", yVar);
  d3.select("#sizeVariable").property("value", sizeVar);
}

function updateAxes() {
  svg.selectAll(".axis").remove();
  svg.selectAll(".labels").remove();

  xScale = d3
    .scaleLinear()
    .domain([0, d3.max(allData, (d) => d[xVar])])
    .range([0, width]);

  svg
    .append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${height})`)
    .call(d3.axisBottom(xScale));

  yScale = d3
    .scaleLinear()
    .domain([0, d3.max(allData, (d) => d[yVar])])
    .range([height, 0]);

  svg
    .append("g")
    .attr("class", "axis")
    .attr("transform", "translate(0,0)")
    .call(d3.axisLeft(yScale));

  sizeScale = d3
    .scaleSqrt()
    .domain([0, d3.max(allData, (d) => d[sizeVar])])
    .range([5, 40]);

  svg
    .append("text")
    .attr("x", width / 2)
    .attr("y", height + margin.bottom - 20)
    .attr("text-anchor", "middle")
    .text(labels[xVar])
    .attr("class", "labels");

  svg
    .append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", -margin.left + 40)
    .attr("text-anchor", "middle")
    .text(labels[yVar])
    .attr("class", "labels");
}

function fade() {
  svg.selectAll(".points").style("opacity", function (d) {
    if (selectedCrime === null) return 0.7;
    if (d.crime === selectedCrime) return 1;
    return 0.1;
  });

  svg.selectAll(".legendRect, .legendText").style("opacity", function (d) {
    if (selectedCrime === null) return 1;
    if (d === selectedCrime) return 1;
    return 0.3;
  });
}

function updateVis() {
  let currentData = allData.filter((d) => d.year === targetYear);

  svg
    .selectAll(".points")
    .data(currentData, (d) => d.crime)
    .join(
      function (enter) {
        return enter
          .append("circle")
          .attr("class", "points")
          .attr("cx", (d) => xScale(d[xVar]))
          .attr("cy", (d) => yScale(d[yVar]))
          .style("fill", (d) => colorScale(d.crime))
          .style("opacity", 0.7)
          .attr("r", 0)
          .on("mouseover", function (event, d) {
            d3.select(this)
              .style("stroke", "white")
              .style("stroke-width", "3px");
            d3.select("#tooltip")
              .style("display", "block")
              .html(
                `<strong>${d.crime}</strong><br>
                                   Crimes: ${d.crimeCount}<br>
                                   Arrest Rate: ${(d.arrestRate * 100).toFixed(
                                     1
                                   )}%`
              )
              .style("left", event.pageX + 20 + "px")
              .style("top", event.pageY - 28 + "px");
          })
          .on("mouseout", function () {
            d3.select(this)
              .style("stroke", "none")
              .style("stroke-width", "0px");
            d3.select("#tooltip").style("display", "none");
          })
          .on("click", function (event, d) {
            if (selectedCrime === d.crime) {
              selectedCrime = null;
              d3.select("#trendline").style("display", "none");
            } else {
              selectedCrime = d.crime;
              createTrend(d.crime);
            }
            fade();
          })
          .transition(t)
          .attr("r", (d) => sizeScale(d[sizeVar]));
      },
      function (update) {
        return update
          .transition(t)
          .attr("cx", (d) => xScale(d[xVar]))
          .attr("cy", (d) => yScale(d[yVar]))
          .attr("r", (d) => sizeScale(d[sizeVar]));
      },
      function (exit) {
        exit.transition(t).attr("r", 0).remove();
      }
    );

  fade();
}

function addLegend() {
  const size = 10;

  svg
    .selectAll(".legendRect")
    .data(crimes)
    .enter()
    .append("rect")
    .attr("class", "legendRect")
    .attr("width", size)
    .attr("height", size)
    .attr("x", width + 10)
    .attr("y", (d, i) => i * 20)
    .style("fill", (d) => colorScale(d))
    .style("cursor", "pointer")
    .on("click", function (event, d) {
      if (selectedCrime === d) {
        selectedCrime = null;
      } else {
        selectedCrime = d;
      }
      fade();
    });

  svg
    .selectAll(".legendText")
    .data(crimes)
    .enter()
    .append("text")
    .attr("class", "legendText")
    .attr("x", width + 24)
    .attr("y", (d, i) => i * 20 + 9)
    .text((d) => d)
    .style("font-size", "10px")
    .style("fill", (d) => colorScale(d))
    .style("cursor", "pointer")
    .on("click", function (event, d) {
      if (selectedCrime === d) {
        selectedCrime = null;
      } else {
        selectedCrime = d;
      }
      fade();
    });
}

function createTrend(crime) {
  d3.select("#trendline").style("display", "block");
  d3.select("#trendline svg").remove();

  const trendData = allData
    .filter((d) => d.crime === crime)
    .sort((a, b) => a.year - b.year);
  const tw = 1000 - margin.left - margin.right;
  const th = 500;
  const tm = { top: 80, right: 250, bottom: 60, left: 100 };
  const svg2 = d3
    .select("#trendline")
    .append("svg")
    .attr("width", tw + tm.left + tm.right)
    .attr("height", th + tm.top + tm.bottom)
    .append("g")
    .attr("transform", `translate(${tm.left},${tm.top})`);

  const tx = d3.scaleLinear().domain([2023, 2026]).range([0, tw]);
  const ty = d3
    .scaleLinear()
    .domain([0, d3.max(trendData, (d) => d[xVar])])
    .range([th, 0]);

  svg2
    .append("g")
    .attr("transform", `translate(0,${th})`)
    .call(
      d3
        .axisBottom(tx)
        .tickFormat(d3.format("d"))
        .tickValues([2023, 2024, 2025, 2026])
    );

  svg2.append("g").call(d3.axisLeft(ty));

  svg2
    .append("path")
    .datum(trendData)
    .attr("fill", "none")
    .attr("stroke", colorScale(crime))
    .attr("stroke-width", 2.5)
    .attr(
      "d",
      d3
        .line()
        .x((d) => tx(d.year))
        .y((d) => ty(d[xVar]))
    );

  svg2
    .append("text")
    .attr("x", tw / 2)
    .attr("y", -5)
    .attr("text-anchor", "middle")
    .style("font-size", "12px")
    .text(`${crime} — ${labels[xVar]} over time`);
}
