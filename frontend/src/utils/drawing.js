import rough from 'roughjs';

export const createElement = (id, x1, y1, x2, y2, type) => {
  const element = {
    id,
    type,
    x1,
    y1,
    x2,
    y2,
    strokeColor: '#ffffff',
    fillColor: 'transparent',
    strokeWidth: 2,
    roughness: 1
  };

  if (type === 'text') {
    element.text = '';
    element.fontSize = 20;
    element.fontFamily = 'Arial, sans-serif';
  }

  return element;
};

export const drawElement = (canvas, element, roughCanvas) => {
  const { x1, y1, x2, y2, type, strokeColor, fillColor, strokeWidth, roughness } = element;

  switch (type) {
    case 'rectangle':
      const rect = roughCanvas.rectangle(x1, y1, x2 - x1, y2 - y1, {
        stroke: strokeColor,
        fill: fillColor,
        strokeWidth,
        roughness
      });
      break;

    case 'ellipse':
      const centerX = (x1 + x2) / 2;
      const centerY = (y1 + y2) / 2;
      const radiusX = Math.abs(x2 - x1) / 2;
      const radiusY = Math.abs(y2 - y1) / 2;
      roughCanvas.ellipse(centerX, centerY, radiusX * 2, radiusY * 2, {
        stroke: strokeColor,
        fill: fillColor,
        strokeWidth,
        roughness
      });
      break;

    case 'line':
      roughCanvas.line(x1, y1, x2, y2, {
        stroke: strokeColor,
        strokeWidth,
        roughness
      });
      break;

    case 'arrow':
      drawArrow(roughCanvas, x1, y1, x2, y2, {
        stroke: strokeColor,
        strokeWidth,
        roughness
      });
      break;

    case 'freehand':
      if (element.points && element.points.length > 0) {
        roughCanvas.linearPath(element.points, {
          stroke: strokeColor,
          strokeWidth,
          roughness
        });
      }
      break;

    case 'text':
      const ctx = canvas.getContext('2d');
      ctx.font = `${element.fontSize}px ${element.fontFamily}`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(element.text || '', x1, y1);
      break;

    default:
      break;
  }
};

const drawArrow = (roughCanvas, x1, y1, x2, y2, options) => {
  // Draw line
  roughCanvas.line(x1, y1, x2, y2, options);

  // Calculate arrowhead
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const arrowLength = 15;
  const arrowAngle = Math.PI / 6;

  const arrowX1 = x2 - arrowLength * Math.cos(angle - arrowAngle);
  const arrowY1 = y2 - arrowLength * Math.sin(angle - arrowAngle);
  const arrowX2 = x2 - arrowLength * Math.cos(angle + arrowAngle);
  const arrowY2 = y2 - arrowLength * Math.sin(angle + arrowAngle);

  // Draw arrowhead
  roughCanvas.line(x2, y2, arrowX1, arrowY1, options);
  roughCanvas.line(x2, y2, arrowX2, arrowY2, options);
};

export const isPointInElement = (x, y, element) => {
  const { x1, y1, x2, y2, type } = element;
  
  switch (type) {
    case 'rectangle':
      return x >= Math.min(x1, x2) && x <= Math.max(x1, x2) &&
             y >= Math.min(y1, y2) && y <= Math.max(y1, y2);

    case 'ellipse':
      const centerX = (x1 + x2) / 2;
      const centerY = (y1 + y2) / 2;
      const radiusX = Math.abs(x2 - x1) / 2;
      const radiusY = Math.abs(y2 - y1) / 2;
      const normalizedX = (x - centerX) / radiusX;
      const normalizedY = (y - centerY) / radiusY;
      return normalizedX * normalizedX + normalizedY * normalizedY <= 1;

    case 'line':
    case 'arrow':
      const distance = pointToLineDistance(x, y, x1, y1, x2, y2);
      return distance < 5; // 5px tolerance

    case 'freehand':
      if (!element.points || element.points.length === 0) return false;
      for (let i = 0; i < element.points.length - 1; i++) {
        const [px1, py1] = element.points[i];
        const [px2, py2] = element.points[i + 1];
        const distance = pointToLineDistance(x, y, px1, py1, px2, py2);
        if (distance < 5) return true;
      }
      return false;

    case 'text':
      // Simple bounding box check for text
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = `${element.fontSize}px ${element.fontFamily}`;
      const metrics = ctx.measureText(element.text || '');
      const textWidth = metrics.width;
      const textHeight = element.fontSize;
      return x >= x1 && x <= x1 + textWidth &&
             y >= y1 - textHeight && y <= y1;

    default:
      return false;
  }
};

const pointToLineDistance = (px, py, x1, y1, x2, y2) => {
  const A = px - x1;
  const B = py - y1;
  const C = x2 - x1;
  const D = y2 - y1;

  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;

  if (lenSq !== 0) {
    param = dot / lenSq;
  }

  let xx, yy;

  if (param < 0) {
    xx = x1;
    yy = y1;
  } else if (param > 1) {
    xx = x2;
    yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }

  const dx = px - xx;
  const dy = py - yy;
  return Math.sqrt(dx * dx + dy * dy);
};

export const exportAsPNG = (canvas) => {
  return canvas.toDataURL('image/png');
};

export const exportAsSVG = (elements, width, height) => {
  let svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">`;
  
  elements.forEach(element => {
    // This is a simplified SVG export
    // In a real implementation, you'd want to use roughjs's SVG generation
    if (element.type === 'rectangle') {
      svg += `<rect x="${Math.min(element.x1, element.x2)}" y="${Math.min(element.y1, element.y2)}" 
                   width="${Math.abs(element.x2 - element.x1)}" height="${Math.abs(element.y2 - element.y1)}" 
                   stroke="${element.strokeColor}" fill="${element.fillColor}" stroke-width="${element.strokeWidth}" />`;
    }
    // Add other element types...
  });
  
  svg += '</svg>';
  return svg;
};
