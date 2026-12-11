import {drawDaylight} from './daylight.js?v=23';
import {drawPlan, drawingBounds, roomArea} from './render.js?v=26';

const areaFormat = new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:2});

class PrintPlanContext extends SVGPlanContext {
    clip() {
        const id=`print-room-${this.elements.length}`;
        this.elements.push(`<defs><clipPath id="${id}"><path d="${this.escape(this.path)}" ${this.transformAttribute()} clip-rule="evenodd"/></clipPath></defs>`,
            `<g clip-path="url(#${id})">`);
        this.stack.at(-1).roomClip=true;
    }

    restore() {
        if (this.stack.at(-1)?.roomClip) {
            this.elements.push('</g>');
            delete this.stack.at(-1).roomClip;
        }
        super.restore();
    }

    createLinearGradient(x1,y1,x2,y2) {
        const id = `print-daylight-${this.elements.length}`;
        const stops = [];
        const entry = this.elements.length;
        this.elements.push('');
        return {
            addColorStop: (offset,color) => {
                stops.push(`<stop offset="${offset}" stop-color="${this.escape(color)}"/>`);
                this.elements[entry] = `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.join('')}</linearGradient></defs>`;
            },
            toString: () => `url(#${id})`
        };
    }
}

function roomLegend(rooms,floor) {
    const table = document.createElement('table');
    table.className = 'room-legend';
    const thead = table.createTHead();
    const title = document.createElement('th');
    title.colSpan = 3;
    title.className = 'room-legend-title';
    title.textContent = 'Legenda místností';
    thead.insertRow().append(title);
    const headers = thead.insertRow();
    for (const label of ['Místnost','Plocha','Podlaží']) {
        const cell = document.createElement('th');
        cell.scope = 'col';
        cell.textContent = label;
        headers.append(cell);
    }
    const body = table.createTBody();
    for (const room of rooms) {
        const row = body.insertRow();
        for (const value of [room.title.trim(),`${areaFormat.format(roomArea(room))} m²`,floor]) {
            row.insertCell().textContent = value;
        }
    }
    return table;
}

export function renderPrintSheet(sheet,plan,floor,amount,drawUnderlay,wallFill,outlineSource=plan.background) {
    const bounds = drawingBounds(plan.shapes,plan.background);
    if (!bounds) return false;
    const target = new PrintPlanContext(Math.ceil(bounds.right-bounds.left),Math.ceil(bounds.bottom-bounds.top));
    target.translate(-bounds.left,-bounds.top);
    drawUnderlay(target);
    if (!plan.monochrome) drawDaylight(target,plan.shapes,amount,'mono',plan.shapes,outlineSource);
    const lineWidth=Math.min(12,Math.max(.15,Math.max(target.canvas.width,target.canvas.height)*.002));
    drawPlan(target,plan.shapes,{theme:'mono',outlineOnly:!wallFill,colorLandscape:!plan.monochrome,colorMarks:!plan.monochrome,lineWidth});
    printWatermark(target);
    const title = document.createElement('h1');
    title.textContent = `${plan.name} · ${floor}`;
    const rooms = plan.shapes.filter(shape=>shape.kind==='room' && shape.title.trim());
    sheet.toggleAttribute('data-legend',Boolean(rooms.length));
    sheet.style.setProperty('--legend-rows',Math.min(rooms.length,4));
    sheet.replaceChildren(title);
    sheet.insertAdjacentHTML('beforeend',target.toSVG());
    if (rooms.length) sheet.append(roomLegend(rooms,floor));
    return true;
}

function printWatermark(target) {
    const logo=document.querySelector('.workspace-whale');
    if (!logo?.naturalWidth) return;
    const canvas=document.createElement('canvas');
    canvas.width=160;
    canvas.height=Math.max(1,Math.round(canvas.width*logo.naturalHeight/logo.naturalWidth));
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#172033';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.globalCompositeOperation='destination-in';
    ctx.drawImage(logo,0,0,canvas.width,canvas.height);
    const {width,height}=target.canvas, short=Math.min(width,height);
    const margin=short*.024, w=short*.075, h=w*canvas.height/canvas.width;
    target.save();
    target.setTransform(1,0,0,1,0,0);
    target.globalAlpha=.14;
    target.drawImage(canvas,width-margin-w,height-margin-h,w,h);
    target.restore();
}
