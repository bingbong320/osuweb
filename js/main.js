console.log("apoiefjaowij");

const canvas = document.getElementById('screen');
const ctx = canvas.getContext("2d");
let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const screenW = window.innerWidth;
    const screenH = window.innerHeight;

    canvas.width = screenW * dpr;
    canvas.height = screenH * dpr;
    canvas.style.width = `${screenW}px`;
    canvas.style.height = `${screenH}px`;

    const targetHeight = screenH * 0.85;
    const targetWidth = screenW * 0.85;
    scale = Math.min(targetWidth / 512, targetHeight / 384);

    offsetX = (screenW - 512 * scale) / 2;
    offsetY = (screenH - 384 * scale) / 2;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function getBezierCurvePoint(controlPoints, T) {
    let newControlPoints = controlPoints
    while (true) {
        let newPoints = [];
        for(let i=0;i<newControlPoints.length - 1;i++) {
            // calc new point location
            let deltaX = newControlPoints[i+1][0] - newControlPoints[i][0];
            let deltaY = newControlPoints[i+1][1] - newControlPoints[i][1];
            
            let newPoint = [newControlPoints[i][0] + deltaX * T, newControlPoints[i][1] + deltaY * T];
            newPoints.push(newPoint);
        }
        newControlPoints = newPoints;
        if (newControlPoints.length < 2) {
            return newPoints[0];
        }
    }
}
function calcPointDraw(pointDataBad) {
    const pointData = pointDataBad.split(',');
    const circleType = (data) => {
        if (Number(data) === 1 || Number(data) === 5) {
            return 'hit';   
        } else if (Number(data) === 2) {
            return 'slider';
        } else {
            return 'spinner';
        }
        
    }
    let pointInfo = {'location':[Number(pointData[0]), Number(pointData[1])], 'timing':pointData[2], 'type':circleType(pointData[3])}

    if (pointInfo['type'] === 'slider') {
        let sliderType = pointData[5][0];
        let sliderData = pointData[5].split('|').slice(1);
        let pixelLength = Number(pointData[7]);
        pointInfo['length'] = pixelLength;
        // calc duration
        if (sliderType === "L") { // horiztonal slider
            // iterate through all the points and draw slider line throughout them
            console.log("bangout", sliderData, pointInfo);
            let points = [pointInfo['location']];
            sliderData.forEach(cp => {
                //console.log(Number(cp.split(':')[1]));
                points.push([Number(cp.split(":")[0]), Number(cp.split(":")[1])]);
            });
            // make the distance points
            let distPoints = [0];
            for (let i=1;i<points.length;i++) {
                distPoints.push(Math.sqrt((points[i][0]-points[i-1][0])**2 + (points[i][1]-points[i-1][1])**2));
            }
            console.log("point data dist", points, distPoints);
            return ['L', points, pointInfo, distPoints];
        } else if (sliderType == "P") { // cirlce
            // you get 3 points, and a pixle length, calculate
            console.log("cicle");
            const P1 = pointInfo['location'];
            const P2 = [Number(sliderData[0].split(':')[0]), Number(sliderData[0].split(':')[1])];
            const P3 = [Number(sliderData[1].split(':')[0]), Number(sliderData[1].split(':')[1])];
            
            const d1 = P1[0]**2 + P1[1]**2;
            const d2 = P2[0]**2 + P2[1]**2;
            const d3 = P3[0]**2 + P3[1]**2;
            const D = 2*(P1[0]*(P2[1]-P3[1]) + P2[0]*(P3[1]-P1[1]) + P3[0]*(P1[1]-P2[1]));
            if (Math.abs(D) < 0.001) {
                console.log("ts finna crash </3");
            }
            const x = (d1*(P2[1]-P3[1])+d2*(P3[1]-P1[1])+d3*(P1[1]-P2[1]))/D;
            const y = (d1*(P3[0]-P2[0])+d2*(P1[0]-P3[0])+d3*(P2[0]-P1[0]))/D;

            const center = [x, y];
            const radius = Math.sqrt((center[0]-P1[0])**2 + (center[1]-P1[1])**2)// distance formula (ewww)
            // now need to solve for arc length 3:
            // first get distance
            // const distance = Math.sqrt((P1[0]-(center[0]+radius))**2 + (P1[1]-center[1])**2)
            const startAngle = Math.atan2(P1[1] - y, P1[0] - x)
            const sweepAngle = (pixelLength/(radius));
            let clockwise = false;
            if (D < 0) {
                clockwise = true;
            }
            let endAngle;
            if (clockwise) {
                endAngle = startAngle - sweepAngle;
            } else {
                endAngle = startAngle + sweepAngle;
            }
            // now we have everything we need to draw the lines
            console.log("it made it all the way here", x, y, radius, startAngle, endAngle, clockwise);
            return ['C', [x, y, radius, startAngle, endAngle, clockwise], pointInfo];
            
        } else { // bezier curve
            console.log("test");
            let pointList = [[pointInfo['location']]];
            sliderData.forEach(cp => {
                if ([Number(cp.split(":")[0]), Number(cp.split(":")[1])][0] == pointList.at(-1).at(-1)[0] && [Number(cp.split(":")[0]), Number(cp.split(":")[1])][1] == pointList.at(-1).at(-1)[1]) {
                    // this means to start new curve
                    console.log("apOEJIFAPOI");
                    pointList.push([]);
                    console.log("aopeiwp");
                }
                console.log("start2");
                //console.log([Number(cp.split(":")[0]), Number(cp.split(":")[1])], pointList.at(-1).at(-1), pointList.at(-1).at(-1)[0] == [Number(cp.split(":")[0]), Number(cp.split(":")[1])][0], pointList);
                pointList.at(-1).push([Number(cp.split(":")[0]), Number(cp.split(":")[1])]);

            });
            const precision = 100;
            let points = [];
            let nextPoint;
            let oldPoint = [0, 0]; // I need to make this equal 
            for (const curve of pointList) {
                for(let i=0;i<=precision;i++) {
                    nextPoint = getBezierCurvePoint(curve, i/precision);
                    let distance = Math.sqrt((nextPoint[0]-oldPoint[0])**2 + (nextPoint[1]-oldPoint[1])**2);
                    if (points.length === 0) {
                        points.push(nextPoint);
                        oldPoint = nextPoint;
                        continue
                    }
                    if (distance === 0) {
                        continue;
                    }
                    if (pixelLength > distance) {
                        points.push(nextPoint);
                        pixelLength -= distance;
                        oldPoint = nextPoint;
                    } else {
                        // scale down to valid distance
                        const multi = pixelLength / distance;
                        const dx = nextPoint[0] - oldPoint[0];
                        const dy = nextPoint[1] - oldPoint[1];
                        const newX = oldPoint[0] + dx*multi;
                        const newY = oldPoint[1] + dy*multi;
                        points.push([newX, newY]);
                        pixelLength = 0;
                        break;
                    }
                }
                if (pixelLength === 0) {
                    return ['L', points, pointInfo];
                }
            };
            // gives us a list of points to iterate through
            let distPoints = [0];
            for (let i=1;i<points.length;i++) {
                distPoints.push(Math.sqrt((points[i][0]-points[i-1][0])**2 + (points[i][1]-points[i-1][1])**2));
            }
            return ['L', points, pointInfo, distPoints];
        }
    } else if (pointInfo['type'] === 'hit') {
        // hit circle lit just return a point
        console.log("here");
        return ['H', pointInfo['location'], pointInfo];
    } else {
        // spinner do wayyy later :3

        console.log("spni spin", pointInfo['type']);
        return 'spin';
    }
}
function trim(pixelLength, p1, p2) {
    // 
    distance = Math.sqrt((p1[0]-p2[0])**2 + (p1[1]-p2[1])**2);
    if (distance > pixelLength) {
        // in order to scale down line, get the slope and then multiply by distance / pixelLength
        const slopeX = p2[0] - p1[0];
        const slopeY = p2[1] - p2[1];
        const multi = distance / pixelLength;
        const newPoint = [p1[0] + slopeX*multi, p1[1] + slopeY * multi];
        return { point: newPoint, length: 0 };
    } else {
        return { point: p2, length: pixelLength - distance};
    }
}
function drawPoint(point, timing, pointTiming, timingInfo, sliderData) {
    const circleRadius = 26.5;
    let circlePoint;
    if (point[0] === "L") {
        // linear drawing
        const drawPoints = point[1];
        console.log(drawPoints, point);
        ctx.beginPath();
        ctx.moveTo(drawPoints[0][0], drawPoints[0][1]);
        drawPoints.forEach(point => {
            ctx.lineTo(point[0], point[1]);
        });
        circlePoint = [drawPoints[0][0], drawPoints[0][1]];
    } else if (point[0] === "C"){
        // circle
        const arcData = point[1];
        ctx.beginPath();
        ctx.arc(arcData[0], arcData[1], arcData[2], arcData[3], arcData[4], arcData[5]);
        circlePoint = point[2]['location'];
    } else if (point[0] === "H") {
        // hit dot
        ctx.beginPath();
        ctx.moveTo(point[1][0], point[1][1]);
        ctx.lineTo(point[1][0] + 0.001, point[1][1]);
        circlePoint = [point[1][0], point[1][1]];
    } 
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.lineWidth = circleRadius * 2;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.lineWidth = circleRadius * 2 - 8;
    ctx.strokeStyle = "rgba(30, 30, 35, 0.85)";
    ctx.stroke();

    if (timing < pointTiming) { // approach circle
        console.log('should draw :3');
        const totalTimePassed = timing - (pointTiming - timingInfo[0])
        const progress = totalTimePassed / timingInfo[0]; // 0 when strat 1 when you should hit
        const alpha = Math.min(1, totalTimePassed / timingInfo[1]);

        const radius = circleRadius * (4-3 * progress);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(circlePoint[0], circlePoint[1], radius, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
        ctx.restore();
    } 
    // slider ball
    if (point[0] === "C" || point[0] === "L") {
        // get the ball point
        const totalTimePassed = Math.max(0, timing - pointTiming);
        // calculate duration
        // sliderdata is bpm sliderMult svMult
        const duration = (point[2]['length'] / (sliderData[1] * 100 * sliderData[2])) * sliderData[0];
        const progress = Math.min(1, totalTimePassed / duration);

        let ballX;
        let ballY;
        if (point[0] === "C") {
            const arcData = point[1];
            const radius = point[1][2];
            const startAngle = point[1][3];
            const pixelLength = point[2]['length'];

            let changeAngle = pixelLength / radius;
            console.log('arcdata :3', arcData, progress, duration, totalTimePassed, pointTiming, timing);
            if (arcData[5]) { // if anticlockwise
                changeAngle = -changeAngle;
                // make sure the angle is neg
            }
            const currentAngle = startAngle + (changeAngle * (progress));
            // cx/cy is center
            ballX = arcData[0]+Math.cos(currentAngle) * radius;
            ballY = arcData[1]+Math.sin(currentAngle) * radius;
        } else {
            const targetDistance = Math.max(Math.min(point[2]['length'], point[2]['length'] * progress), 0);

            // binary search because not built in 3:
            let [lo, hi] = [0, point[3].length - 1];
            console.log(point[3]);
            while (lo < hi - 1) {
                let midPoint = (lo+hi) >> 1;
                if (point[3][midPoint] <= targetDistance) {
                    lo = midPoint;
                } else {
                    hi = midPoint;
                }
            }
            console.log('hi lo', hi, lo) // how because I need to calc 
            const finalSegLength = point[3][hi] - point[3][lo];
            const remainingLength = targetDistance - point[3][lo];
            console.log(finalSegLength, remainingLength);
            let slopeMult = 0;
            if (finalSegLength > 0) {
                slopeMult = remainingLength / finalSegLength;
            }
            const relX = (point[1][hi][0] - point[1][lo][0]) * slopeMult;
            const relY = (point[1][hi][1] - point[1][lo][1]) * slopeMult;

            console.log(slopeMult, relX, relY);
            ballX = point[1][lo][0] + relX;
            ballY = point[1][lo][1] + relY;
        }
        // yay now we have the balls coordinates ^w^
        ctx.save();
        ctx.beginPath();
        ctx.arc(ballX, ballY, circleRadius, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#000000";
        ctx.stroke();
        ctx.restore();
    }
}
function getApproachTiming(ar) {
    let preempt;
    let fadeIn;

    if (ar < 5) {
        preempt = 1200 + 600 * (5 - ar) / 5;
        fadeIn = 800 + 400 * (5 - ar) / 5;
    } else if (ar > 5) {
        preempt = 1200 - 750 * (ar - 5) / 5;
        fadeIn = 800 - 500 * (ar - 5) / 5;
    } else {
        preempt = 1200;
        fadeIn = 800;
    }
    console.log('ar here: ', preempt, fadeIn);
    return [preempt, fadeIn];
}
async function playMap(map) {
    // option #1 I have a big while loop going and just checks if it should draw the line
    // option #2 I iterate through each object and just wait the amount of time between each of them
    
    // parsing time :3
    console.log('starting parse')
    const response = await fetch("maps/Stefan Karl Stefansson & Mani Svavarsson - We are Number One (- G I D Z -) [No.1].osu");
    console.log("here");
    if (!response.ok) {
        console.log("ahhh something wrong bad happen with map bad bad bad");
        return;
    }
    const data = (await response.text()).split('\n');
    console.log(data);
    let parsedData = [];
    for (const line of data) {
        if (!line || line.startsWith('osu file format') || line === "\n" || line === " " || line === "" || line === "\r") {
            continue;
        }
        if (line[0] === '[') {
            // new data intery
            parsedData.push([]);
        } else {
            parsedData.at(-1).push(line.trim());
        }
    }
    console.log(parsedData);
    const general = parsedData[0];
    const editor = parsedData[1];
    const metaData = parsedData[2];
    console.log("???", parsedData[3]);
    const difficulty = parsedData[3].map(line => Number(line.split(":")[1]))
    const events = parsedData[4];
    const timingPoints = parsedData[5].map(line => line.split(','));
    const colors = parsedData[6];
    const mapPoints = parsedData[7];

    // parsing some of the data:
    let BPM = Number(timingPoints[0][2]); // NEED FIX LATER FOR SONGS WITH BPM AS NOT FIRST POINT IN LIST
    let sliderMult = difficulty[4];
    let svMulti = 1;

    console.log(mapPoints);
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    console.log("haii");
    const toDraw = [];
    mapPoints.forEach(point => {
        const pointData = calcPointDraw(point);
        if (pointData === 'spin') {
            return;
        }
        toDraw.push(pointData);
    });
    console.log(toDraw);
    console.log("done with that");
    const startTime = Date.now() - 30000;
    console.log(difficulty);
    const arData = getApproachTiming(Number(difficulty[3]));
    console.log(arData);
    function mapLoop() {
        console.log('next frame', Date.now() + 30000 - startTime);
        const dpr = window.devicePixelRatio || 1;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(
            scale * dpr, 0,
            0, scale * dpr,
            offsetX * dpr, offsetY * dpr
        );
        currentRelativeTime = Date.now() - startTime;
        // update settings:
        if (timingPoints.length > 0 && Number(timingPoints[0][0]) <= currentRelativeTime) {
            // update data
            const point = timingPoints[0];
            if (Number(point[6]) === 1) {
                // uninherited = 1, bpm change and stuff
                BPM = 60000/point[1];
                svMulti = 1;
            } else {
                // uninherited = 2, change the other stuff
                svMulti = -100/point[1];
            }
            timingPoints.shift();
        }
        toDraw.forEach(object => {
            // check if it should be drewn
            //console.log('object:', object);
            const timing = Number(object[2]['timing']);
            //console.log(object[2], timing);
            if (timing + arData[1] > currentRelativeTime && timing-arData[0] < currentRelativeTime) {
                drawPoint(object, currentRelativeTime, timing, arData, [BPM, sliderMult, svMulti]);
            }
        });
        requestAnimationFrame(mapLoop);
    }
    mapLoop();
    // animation loop
    
    // cap frame rate (wait for next available frame)
}


// THINGS TO DO

// ANIMATIONS:
// basically, precalculate all the different things to draw and then add them to big array
// then check which ones should be drawn and if they should then draw if not then don't draw them
// when you click on a hit object / slider ends remove from list to draw


// connect to github
// hit circles
// make the sliders thick
// make them disapear
// make sliders slide
// make the circles around the hit circles



//fetch()


console.log("starting draw test");
//drawPoint("100,100,2000,2,0,L|300:100|300:300,1,350");
console.log("wowe we got through the first one");
//drawPoint("100,200,1000,2,0,P|200:100|300:200,1,314.16");
console.log("ohhh boy we're in for a rough one :0");
//drawPoint("100,250,3000,2,0,B|150:100|250:200|250:200|350:100|400:250,1,400");
playMap('');