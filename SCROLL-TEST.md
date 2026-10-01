# Scroll Test Guide

## Server Running
http://localhost:3000

## Test Smooth Scroll

### 1. Open DevTools Console (F12)

Check for these messages:
```
✅ Lenis module loaded: {Lenis: ...}
✅ Lenis instance created: {instance: ...}
```

If you see ❌ errors, let me know what they are.

### 2. Go to Homepage (/) and test scrolling:

- Scroll down slowly - should feel smooth with inertia
- Try quick scroll - should have momentum
- Release mouse - page should continue scrolling with easing

### 3. Click Navigation Links:

Click in header menu:
- Услуги (#services)
- Ниши (#niches)  
- Результаты (#results)
- Отзывы (#reviews)
- Заявка (#contact)

Should scroll smoothly to each section.

### 4. Click "Листайте дальше" button on Hero

Should scroll smoothly to Services section.

### 5. Check window.__lenisInstance

In console run:
```javascript
window.__lenisInstance
```

Should show the Lenis instance object.

### 6. Manual Test with JavaScript

Run this in console:
```javascript
if (window.lenisSmoothScrollTo) {
  window.lenisSmoothScrollTo('#results', { duration: 1.5 });
} else {
  console.log('⚠️ lenisSmoothScrollTo not available');
}
```

Page should scroll to Results section smoothly.

## Expected Behavior

✅ Smooth, premium scroll feel (like Awwwards sites)
✅ Inertia/momentum when releasing scroll wheel
✅ Smooth anchor navigation
✅ No jumpy or instant scrolling

## Troubleshooting

If scroll doesn't feel smooth:

1. Check browser console for errors
2. Verify `window.__lenisInstance` exists
3. Try clearing browser cache (Cmd+Shift+R / Ctrl+Shift+F5)
4. Restart dev server if needed

---

If you're still having issues after these tests, please share:
- Browser console output
- Any error messages
- What browser/version you're using
