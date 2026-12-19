const r = new Rect(2, 3).withWidth(4).withHeight(5);
check('rectangle keeps its contract', r.area() === 20);
check('any Shape substitutes cleanly in client code', totalArea([new Rect(2, 3), new Sq(4)]) === 22);
check('Square no longer lies about setWidth/setHeight (it has none)', typeof new Sq(2).setWidth === 'undefined');
check('shapes are immutable so no hidden aliasing surprises', (() => { const a = new Rect(1, 1); a.withWidth(9); return a.w === 1; })());
