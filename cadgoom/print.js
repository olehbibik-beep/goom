import {drawDaylight} from './daylight.js?v=9';
import {drawPlan, drawingBounds, roomArea} from './render.js?v=9';

const areaFormat = new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:2});

class PrintPlanContext extends SVGPlanContext {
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

export function renderPrintSheet(sheet,plan,floor,amount,drawUnderlay,wallFill) {
    const bounds = drawingBounds(plan.shapes,plan.background);
    if (!bounds) return false;
    const target = new PrintPlanContext(Math.ceil(bounds.right-bounds.left),Math.ceil(bounds.bottom-bounds.top));
    target.translate(-bounds.left,-bounds.top);
    drawUnderlay(target);
    drawDaylight(target,plan.shapes,amount,'mono');
    drawPlan(target,plan.shapes,{theme:'mono',outlineOnly:!wallFill,colorLandscape:true});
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
