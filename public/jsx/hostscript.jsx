// =========================================================================
// json2.js (JSON polyfill)
// https://github.com/douglascrockford/JSON-js/blob/master/json2.js
// Public Domain.
// =========================================================================
if (typeof JSON !== 'object') {
    JSON = {};
}

(function () {
    'use strict';

    var rx_one = /^[\],:{}\s]*$/,
        rx_two = /\\(?:["\\\/bfnrt]|u[0-9a-fA-F]{4})/g,
        rx_three = /"[^"\\\n\r]*"|true|false|null|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?/g,
        rx_four = /(?:^|:|,)(?:\s*\[)+/g,
        rx_escapable = /[\\"\u0000-\u001f\u007f-\u009f\u00ad\u0600-\u0604\u070f\u17b4\u17b5\u200c-\u200f\u2028-\u202f\u2060-\u206f\ufeff\ufff0-\uffff]/g,
        rx_dangerous = /[\u0000\u00ad\u0600-\u0604\u070f\u17b4\u17b5\u200c-\u200f\u2028-\u202f\u2060-\u206f\ufeff\ufff0-\uffff]/g;

    function f(n) {
        // Format integers to have at least two digits.
        return n < 10
            ? '0' + n
            : n;
    }

    function this_value() {
        return this.valueOf();
    }

    if (typeof Date.prototype.toJSON !== 'function') {

        Date.prototype.toJSON = function () {

            return isFinite(this.valueOf())
                ? this.getUTCFullYear() + '-' +
                        f(this.getUTCMonth() + 1) + '-' +
                        f(this.getUTCDate()) + 'T' +
                        f(this.getUTCHours()) + ':' +
                        f(this.getUTCMinutes()) + ':' +
                        f(this.getUTCSeconds()) + 'Z'
                : null;
        };

        Boolean.prototype.toJSON = this_value;
        Number.prototype.toJSON = this_value;
        String.prototype.toJSON = this_value;
    }

    var gap,
        indent,
        meta,
        rep;


    function quote(string) {

// If the string contains no control characters, no quote characters, and no
// backslash characters, then we can safely slap quotes around it.
// Otherwise we must also replace the offending characters with safe escape
// sequences.

        rx_escapable.lastIndex = 0;
        return rx_escapable.test(string)
            ? '"' + string.replace(rx_escapable, function (a) {
                var c = meta[a];
                return typeof c === 'string'
                    ? c
                    : '\\u' + ('0000' + a.charCodeAt(0).toString(16)).slice(-4);
            }) + '"'
            : '"' + string + '"';
    }


    function str(key, holder) {

// Produce a string from holder[key].

        var i,          // The loop counter.
            k,          // The member key.
            v,          // The member value.
            length,
            mind = gap,
            partial,
            value = holder[key];

// If the value has a toJSON method, call it to obtain a replacement value.

        if (value && typeof value === 'object' &&
                typeof value.toJSON === 'function') {
            value = value.toJSON(key);
        }

// If we were called with a replacer function, then call the replacer to
// obtain a replacement value.

        if (typeof rep === 'function') {
            value = rep.call(holder, key, value);
        }

// What happens next depends on the value's type.

        switch (typeof value) {
        case 'string':
            return quote(value);

        case 'number':

// JSON numbers must be finite. Encode non-finite numbers as null.

            return isFinite(value)
                ? String(value)
                : 'null';

        case 'boolean':
        case 'null':

// If the value is a boolean or null, convert it to a string. Note:
// typeof null does not produce 'null'. The case is included here in
// the remote chance that this gets fixed someday.

            return String(value);

// If the value is an object, we have three cases: null, array, and object.

        case 'object':

// Due to a specification blunder in ECMAScript, typeof null is 'object',
// so watch out for that case.

            if (!value) {
                return 'null';
            }

// Make an array to hold the partial results of stringifying this object value.

            gap += indent;
            partial = [];

// Is the value an array?

            if (Object.prototype.toString.apply(value) === '[object Array]') {

// The value is an array. Stringify every element. Use null as a placeholder
// for non-JSON values.

                length = value.length;
                for (i = 0; i < length; i += 1) {
                    partial[i] = str(i, value) || 'null';
                }

// Join all of the elements together, separated with commas, and wrap them in
// brackets.

                v = partial.length === 0
                    ? '[]'
                    : gap
                        ? '[\n' + gap + partial.join(',\n' + gap) + '\n' + mind + ']'
                        : '[' + partial.join(',') + ']';
                gap = mind;
                return v;
            }

// If the value is an object, process all of its elements.

            if (rep && typeof rep === 'object') {
                length = rep.length;
                for (i = 0; i < length; i += 1) {
                    if (typeof rep[i] === 'string') {
                        k = rep[i];
                        v = str(k, value);
                        if (v) {
                            partial.push(quote(k) + (
                                gap
                                    ? ': '
                                    : ':'
                            ) + v);
                        }
                    }
                }
            } else {

// Otherwise, iterate through all of the keys in the object.

                for (k in value) {
                    if (Object.prototype.hasOwnProperty.call(value, k)) {
                        v = str(k, value);
                        if (v) {
                            partial.push(quote(k) + (
                                gap
                                    ? ': '
                                    : ':'
                            ) + v);
                        }
                    }
                }
            }

// Join all of the member texts together, separated with commas,
// and wrap them in braces.

            v = partial.length === 0
                ? '{}'
                : gap
                    ? '{\n' + gap + partial.join(',\n' + gap) + '\n' + mind + '}'
                    : '{' + partial.join(',') + '}';
            gap = mind;
            return v;
        }
    }

// If the JSON object does not yet have a stringify method, give it one.

    if (typeof JSON.stringify !== 'function') {
        meta = {    // table of character substitutions
            '\b': '\\b',
            '\t': '\\t',
            '\n': '\\n',
            '\f': '\\f',
            '\r': '\\r',
            '"': '\\"',
            '\\': '\\\\'
        };
        JSON.stringify = function (value, replacer, space) {

// The stringify method takes a value and an optional replacer, and an optional
// space parameter, and returns a JSON text. The replacer can be a function
// that can replace values, or an array of strings that will select the keys.
// A default replacer method can be provided. Use of the space parameter can
// produce text that is more easily readable.

            var i;
            gap = '';
            indent = '';

// If the space parameter is a number, make an indent string containing that
// many spaces.

            if (typeof space === 'number') {
                for (i = 0; i < space; i += 1) {
                    indent += ' ';
                }

// If the space parameter is a string, it will be used as the indent string.

            } else if (typeof space === 'string') {
                indent = space;
            }

// If there is a replacer, it must be a function or an array.
// Otherwise, throw an error.

            rep = replacer;
            if (replacer && typeof replacer !== 'function' &&
                    (typeof replacer !== 'object' ||
                    typeof replacer.length !== 'number')) {
                throw new Error('JSON.stringify');
            }

// Make a fake root object containing our value under the key of ''.
// Return the result of stringifying the value.

            return str('', {'': value});
        };
    }


// If the JSON object does not yet have a parse method, give it one.

    if (typeof JSON.parse !== 'function') {
        JSON.parse = function (text, reviver) {

// The parse method takes a text and an optional reviver function, and returns
// a JavaScript value if the text is a valid JSON text.

            var j;

            function walk(holder, key) {

// The walk method is used to recursively walk the resulting structure so
// that modifications can be made.

                var k, v, value = holder[key];
                if (value && typeof value === 'object') {
                    for (k in value) {
                        if (Object.prototype.hasOwnProperty.call(value, k)) {
                            v = walk(value, k);
                            if (v !== undefined) {
                                value[k] = v;
                            } else {
                                delete value[k];
                            }
                        }
                    }
                }
                return reviver.call(holder, key, value);
            }


// Parsing happens in four stages. In the first stage, we replace certain
// Unicode characters with escape sequences. JavaScript handles many characters
// incorrectly, either silently deleting them, or treating them as line endings.

            text = String(text);
            rx_dangerous.lastIndex = 0;
            if (rx_dangerous.test(text)) {
                text = text.replace(rx_dangerous, function (a) {
                    return '\\u' +
                            ('0000' + a.charCodeAt(0).toString(16)).slice(-4);
                });
            }

// In the second stage, we run the text against regular expressions that look
// for non-JSON patterns. We are especially concerned with '()' and 'new'
// because they can cause invocation, and '=' because it can cause mutation.
// But just to be safe, we want to reject all unexpected forms.

// We split the second stage into 4 regexp operations in order to work around
// crippling limitations in IE's and Safari's regexp engines. First we remove
// the JSON notation tokens from the text. Then we remove all simple value tokens.
// Then we remove the '[]' character pair. Finally, we look to see that the remaining
// text is made up of whitespace tokens.

            if (
                rx_one.test(
                    text
                        .replace(rx_two, '@')
                        .replace(rx_three, ']')
                        .replace(rx_four, '')
                )
            ) {

// In the third stage we use the eval function to compile the text into a
// JavaScript structure. The '{' operator is subject to interpretation in
// JavaScript, depending on context. We force the '{' to be interpreted as
// an object literal rather than a block delineation by wrapping the text in
// parentheses.

                j = eval('(' + text + ')');

// In the optional fourth stage, we recursively walk the new structure, passing
// each name/value pair to a reviver function for possible transformation.

                return typeof reviver === 'function'
                    ? walk({'': j}, '')
                    : j;
            }

// If the text is not JSON parseable, then a SyntaxError is thrown.

            throw new SyntaxError('JSON.parse');
        };
    }
}());

// Rebuilt from scratch on every load. Reusing the existing object kept
// exports that a newer version had removed, so refreshing the panel could
// still reach stale code until After Effects was restarted.
var donyToolsNamespace = ($.global.com_dony_tools = {});

(function (exports) {

// =========================================================================
// Message buffer
//
// The panel shows these entries as in-panel toasts. Replaces alert(), which
// froze After Effects until the user dismissed it -- a modal dialog for
// "please select a layer" stops the whole application.
//
// ES3: no Array.forEach / JSON shorthand. json2.js above provides JSON.
// =========================================================================
var __messages = [];

function report(kind, message) {
    __messages[__messages.length] = { kind: String(kind), message: String(message) };
}

/**
 * Packs a host call's return value together with whatever it queued, so the panel
 * collects both in one evalScript.
 *
 * Every evalScript runs on the host's main thread and After Effects neither draws nor
 * responds while it does. Draining the queue used to cost a second round trip after each
 * action, which doubled that freeze for no reason.
 *
 * Shape: {"r": "<the result, as a string>", "m": [{"kind": ..., "message": ...}, ...]}.
 * A void return becomes "", which is what the panel already got from evalScript.
 */
function envelope(result) {
    var payload = {
        r: (result === undefined || result === null) ? "" : String(result),
        m: __messages
    };
    __messages = [];
    return JSON.stringify(payload);
}


// Función para obtener la ruta del script
function getScriptPath() {
    try {
        // Usar directamente la carpeta de documentos del usuario
        var userFolder = new Folder(Folder.myDocuments.fsName + "/Adobe/dony Tools Data");
        if (!userFolder.exists) {
            userFolder.create();
        }
        return userFolder.fsName;
    } catch (e) {
        report("error", "Error getting script path: " + e.toString());
        return null;
    }
}

// Función para analizar JSON
function parseJSON(str) {
    try {
        // Now using the polyfill if native JSON is not available
            return JSON.parse(str);
    } catch (e) {
        throw new Error("Invalid JSON: " + e.message);
    }
}




/**
 * True when some installed effect looks like Twixtor.
 *
 * app.effects is a read-only array of every effect After Effects has loaded, with each
 * entry's displayName, matchName and category. It touches nothing in the project, which
 * is the whole point: the probe below has to apply the effect to a real layer, and for
 * the many users who do not own Twixtor that was a composition created and destroyed in
 * their project for an answer app.effects already had.
 *
 * It is not free: reading it took 200 ms with 1,396 effects on AE 2026 for Windows and
 * about 900 ms in a macOS VM. Every access rebuilds the whole array, so read it once and
 * loop over the copy; indexing app.effects[i] inside the loop hangs After Effects.
 *
 * Only used to rule Twixtor out. When it says yes, the probe still decides.
 */
function twixtorMightBeInstalled() {
    var effects = app.effects;
    if (!effects) return true; // Unknown: let the probe answer.
    for (var i = 0; i < effects.length; i++) {
        var entry = effects[i];
        var name = String(entry.displayName) + " " + String(entry.matchName);
        if (name.indexOf("Twixtor") !== -1 || name.indexOf("twixtor") !== -1) return true;
    }
    return false;
}

// Detecta si Twixtor está instalado y si es compatible (v5+)
// Las propiedades usadas por la extensión (Speed %, Frame Rate, Motion Vectors,
// Image Prep, Frame Interp, Warping) tienen los mismos nombres desde v5 hasta v8.
// Versiones anteriores a v5 usan nombres distintos.
//
// The answer is cached for as long as this namespace lives, which is one panel session:
// the panel reloads hostscript.jsx on mount and "Refresh dony Tools" rebuilds it. Without
// the cache, switching away from the Twixtor tab and back ran the whole probe again.
var __twixtorInfo = null;

function getTwixtorInfo() {
    if (__twixtorInfo !== null) return __twixtorInfo;

    var tempComp = null;
    var tempSolid = null;
    var tempSolidSource = null;
    var tempSolidsFolder = null;
    var undoStarted = false;
    var result = { installed: false, name: "", variant: "", compatible: false };

    if (!twixtorMightBeInstalled()) {
        __twixtorInfo = JSON.stringify(result);
        return __twixtorInfo;
    }

    try {
        // The probe adds and removes a composition and a solid. Without a group those land
        // in the user's undo stack as separate steps, for something they never asked for.
        app.beginUndoGroup("Detect Twixtor");
        undoStarted = true;

        var itemsBefore = app.project.numItems;
        tempComp = app.project.items.addComp("__twixtor_detect__", 100, 100, 1, 1, 24);
        tempSolid = tempComp.layers.addSolid([0, 0, 0], "__detect__", 100, 100, 1);
        tempSolidSource = tempSolid.source;
        // addSolid files the solid under a root "Solids" folder and creates that folder when
        // the project has none, so a fresh project kept an empty one after the probe. The
        // name is localized, so the folder is recognized by the item count instead: comp,
        // solid and folder make three new items, comp and solid alone make two.
        if (app.project.numItems - itemsBefore === 3) {
            tempSolidsFolder = tempSolidSource.parentFolder;
        }
        var fx = null;
        
        // Intentar Twixtor Pro primero, luego Twixtor regular
        try {
            fx = tempSolid.Effects.addProperty("Twixtor Pro");
            result.variant = "pro";
        } catch (e) {
            try {
                fx = tempSolid.Effects.addProperty("Twixtor");
                result.variant = "regular";
            } catch (e2) {
                // Ni Pro ni regular encontrado
            }
        }
        
        if (fx) {
            result.installed = true;
            result.name = fx.name;
            
            // Verificar compatibilidad: "Image Prep" existe desde v5+
            // Si la propiedad existe, las demás propiedades también coinciden
            try {
                var ip = fx.property("Image Prep");
                result.compatible = (ip !== null);
            } catch (e) {
                result.compatible = false;
            }
        }

        __twixtorInfo = JSON.stringify(result);
        return __twixtorInfo;
    } catch (e) {
        result.error = e.toString();
        // A failed probe is not cached: the next call gets to try again.
        return JSON.stringify(result);
    } finally {
        if (tempSolid) {
            try {
                tempSolid.remove();
            } catch (e) {}
        }

        if (tempComp) {
            try {
                tempComp.remove();
            } catch (e) {}
        }

        if (tempSolidSource) {
            try {
                if (!tempSolidSource.usedIn || tempSolidSource.usedIn.length === 0) {
                    tempSolidSource.remove();
                }
            } catch (e) {
                try {
                    tempSolidSource.remove();
                } catch (e2) {}
            }
        }

        if (tempSolidsFolder) {
            try {
                if (tempSolidsFolder !== app.project.rootFolder && tempSolidsFolder.numItems === 0) {
                    tempSolidsFolder.remove();
                }
            } catch (e) {}
        }

        if (undoStarted) {
            try {
                app.endUndoGroup();
            } catch (e) {}
        }
    }
}

/** Named groups sit outside Layer.numProperties, which only counts indexed groups. */
var EXPRESSION_GROUPS = [
    "ADBE Transform Group", "ADBE Text Properties", "ADBE Root Vectors Group",
    "ADBE Audio Group", "ADBE Time Remapping", "ADBE Layer Styles", "ADBE Layer Overrides",
    "ADBE Material Options Group", "ADBE Camera Options Group", "ADBE Light Options Group"
];

function twixtorHasFrames(layer) {
    return !(layer instanceof CameraLayer || layer instanceof LightLayer || layer.nullLayer || layer.adjustmentLayer);
}

/** Precomposing replaces a layer in this comp. Record direct references that would change. */
function collectExpressionTargets(property, comp, targets) {
    if (!property) return;
    if (property.propertyType === PropertyType.PROPERTY) {
        if (!property.canSetExpression || !property.expressionEnabled) return;
        var expression = property.expression;
        var references = /\bthisComp\s*\.\s*layer\s*\(\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|(\d+))\s*\)/g;
        var match;
        while ((match = references.exec(expression)) !== null) {
            if (match[3]) {
                targets[Number(match[3])] = true;
            } else {
                var name = (match[1] !== undefined ? match[1] : match[2]).replace(/\\(['"\\])/g, "$1");
                var target = comp.layer(name);
                if (target) targets[target.index] = true;
            }
        }
        return;
    }
    for (var p = 1; p <= property.numProperties; p++) {
        collectExpressionTargets(property.property(p), comp, targets);
    }
}

function findExpressionTargets(comp) {
    var targets = {};
    for (var i = 1; i <= comp.numLayers; i++) {
        var layer = comp.layer(i);
        collectExpressionTargets(layer, comp, targets);
        for (var g = 0; g < EXPRESSION_GROUPS.length; g++) {
            collectExpressionTargets(layer.property(EXPRESSION_GROUPS[g]), comp, targets);
        }
    }
    return targets;
}

// Función para precomponer y aplicar Twixtor Pro
function precomposeAndApplyTwixtor(settingsObj) {
    var undoStarted = false;
    // settingsObj: { speed, frameRate, motionVectors, imagePrep, frameInterp, warping, batch }
    var targetSpeed = parseFloat(settingsObj.speed);
    if (isNaN(targetSpeed)) {
        report("warning", "Please enter a valid number for speed");
        return "invalid_speed";
    }

    var inputFrameRate = parseFloat(settingsObj.frameRate) || 30;
    var motionVectors = parseInt(settingsObj.motionVectors) || 1;
    var imagePrep = parseInt(settingsObj.imagePrep) || 2;
    var frameInterp = parseInt(settingsObj.frameInterp) || 3;
    var warping = parseInt(settingsObj.warping) || 2;
    var batchMode = settingsObj.batch === true;
    
    var activeItem = app.project.activeItem;

    if (activeItem && activeItem instanceof CompItem && activeItem.selectedLayers.length > 0) {
        var selectedLayers = activeItem.selectedLayers;
        // The host checks the live selection even if the panel saw something different.
        var requested = batchMode ? selectedLayers : [selectedLayers[0]];
        var eligible = [];
        var withoutFrames = 0;
        for (var i = 0; i < requested.length; i++) {
            if (twixtorHasFrames(requested[i])) eligible.push(requested[i]);
            else withoutFrames++;
        }
        if (withoutFrames) {
            var label = withoutFrames === 1 ? "1 layer without frames" : withoutFrames + " layers without frames";
            report("warning", "Twixtor skipped " + label + ".");
        }
        if (eligible.length === 0) return "error";

        var targets = findExpressionTargets(activeItem);
        var layerIndices = [];
        var referenced = [];
        for (var e = 0; e < eligible.length; e++) {
            var layer = eligible[e];
            if (targets[layer.index]) referenced.push(layer.name);
            else layerIndices.push({ index: layer.index, name: layer.name });
        }
        if (referenced.length) {
            report("warning", "Twixtor skipped layers referenced by expressions: " + referenced.join(", ") + ".");
        }
        if (layerIndices.length === 0) return "error";

        if (layerIndices.length === 1) {
            // Single layer mode — original behavior
            var originalLayerName = layerIndices[0].name;
            var selectedLayerIndex = layerIndices[0].index;
            
            app.beginUndoGroup("Precompose and Apply Twixtor Pro");
            undoStarted = true;

            try {
                activeItem.layers.precompose(
                    [selectedLayerIndex],
                    originalLayerName + " Pre-Comp",
                    true
                );

                var firstPrecompLayer = activeItem.layer(selectedLayerIndex);

                var twixtorEffect = firstPrecompLayer.Effects.addProperty("Twixtor Pro");
                if (twixtorEffect) {
                    try {
                        twixtorEffect.property("Input: Frame Rate").setValue(inputFrameRate);
                        twixtorEffect.property("Motion Vectors").setValue(motionVectors);
                        twixtorEffect.property("Image Prep").setValue(imagePrep);
                        twixtorEffect.property("Frame Interp").setValue(frameInterp);
                        twixtorEffect.property("Warping").setValue(warping);

                        var speedProperty = twixtorEffect.property("Speed %");
                        var comp = app.project.activeItem;
                        var frameDuration = (comp && comp instanceof CompItem) ? comp.frameDuration : 0.033;
                        speedProperty.setValueAtTime(0, 100);
                        speedProperty.setValueAtTime(frameDuration, targetSpeed);
                        
                        activeItem.layers.precompose(
                            [selectedLayerIndex],
                            originalLayerName + " Twixtored",
                            true
                        );
                        
                        return "success";
                    } catch (settingsError) {
                        report("error", "Error applying settings: " + settingsError.toString());
                        return "error";
                    }
                } else {
                    report("error", "Failed to apply Twixtor Pro. Make sure the effect is installed.");
                    return "error";
                }
            } catch (e) {
                report("error", "Error: " + e.toString());
                return "error";
            } finally {
                // One end per begin, guaranteed even if a handler above throws.
                if (undoStarted) {
                    try {
                        app.endUndoGroup();
                    } catch (endErr) {}
                }
                undoStarted = false;
            }
        } else {
            // Process higher indices first so they cannot shift the remaining targets.
            layerIndices.sort(function(a, b) { return b.index - a.index; });

            app.beginUndoGroup("Batch Precompose and Apply Twixtor Pro");
            undoStarted = true;

            var successCount = 0;
            var errorCount = 0;

            try {
                for (var j = 0; j < layerIndices.length; j++) {
                    var layerInfo = layerIndices[j];
                    try {
                        activeItem.layers.precompose(
                            [layerInfo.index],
                            layerInfo.name + " Pre-Comp",
                            true
                        );

                        var precompLayer = activeItem.layer(layerInfo.index);
                        var effect = precompLayer.Effects.addProperty("Twixtor Pro");

                        if (effect) {
                            effect.property("Input: Frame Rate").setValue(inputFrameRate);
                            effect.property("Motion Vectors").setValue(motionVectors);
                            effect.property("Image Prep").setValue(imagePrep);
                            effect.property("Frame Interp").setValue(frameInterp);
                            effect.property("Warping").setValue(warping);

                            var spd = effect.property("Speed %");
                            var fd = activeItem.frameDuration;
                            spd.setValueAtTime(0, 100);
                            spd.setValueAtTime(fd, targetSpeed);

                            activeItem.layers.precompose(
                                [layerInfo.index],
                                layerInfo.name + " Twixtored",
                                true
                            );

                            successCount++;
                        } else {
                            errorCount++;
                        }
                    } catch (layerErr) {
                        errorCount++;
                    }
                }

                if (errorCount > 0) {
                    report("warning", "Batch Twixtor: " + successCount + " layers processed, " + errorCount + " failed.");
                }
                return successCount > 0 ? "success" : "error";
            } catch (e) {
                report("error", "Error in batch processing: " + e.toString());
                return "error";
            } finally {
                // One end per begin, guaranteed even if a handler above throws.
                if (undoStarted) {
                    try {
                        app.endUndoGroup();
                    } catch (endErr) {}
                }
                undoStarted = false;
            }
        }
    } else {
        report("warning", "Please select a layer in the active composition.");
        return "error";
    }
}

// Función para mover el punto de anclaje
function moveAnchorPoint(position, offsetX, offsetY) {
    var undoStarted = false;
    // Validar que los valores de offset sean números válidos
    offsetX = parseFloat(offsetX);
    offsetY = parseFloat(offsetY);
    
    if (isNaN(offsetX) || isNaN(offsetY)) {
        report("warning", "Please enter valid numbers for offset values");
        return "invalid_offset";
    }
    
    var handle = ANCHOR_HANDLES[position];
    if (!handle) {
        report("warning", "Unknown anchor position: " + position);
        return "error";
    }

    var activeItem = app.project.activeItem;

    if (activeItem && activeItem instanceof CompItem && activeItem.selectedLayers.length > 0) {
        app.beginUndoGroup("Move Anchor Point");
        undoStarted = true;

        try {
            var selectedLayers = activeItem.selectedLayers;
            var time = activeItem.time;
            // Several layers share one box in comp space; a single layer uses its own rect.
            var box = selectedLayers.length > 1 ? calculateLayersBounds(selectedLayers, time) : null;
            var skipped = 0;

            for (var i = 0; i < selectedLayers.length; i++) {
                var layer = selectedLayers[i];
                var originalAnchor = layer.anchorPoint.value;
                var target;

                // A positive Y offset moves the anchor up. With several layers the offset is in
                // comp pixels, like the box it moves along.
                if (box) {
                    target = compToLayerPlane(
                        layerToCompMatrix(layer, time),
                        box.left + box.width * handle[0] + offsetX,
                        box.top + box.height * handle[1] - offsetY,
                        originalAnchor[2] || 0
                    );
                    if (!target) {
                        skipped++;
                        continue;
                    }
                } else {
                    var rect = layer.sourceRectAtTime(time, false);
                    target = [
                        rect.left + rect.width * handle[0] + offsetX,
                        rect.top + rect.height * handle[1] - offsetY
                    ];
                }

                // Moving the anchor by d in layer space shifts the content by -L*d in the
                // parent's space (L = scale, rotation and orientation), so the position moves
                // by +L*d to keep the layer still on screen.
                var linear = layerMatrix(layer, time);
                var dx = target[0] - originalAnchor[0];
                var dy = target[1] - originalAnchor[1];
                var originalPosition = layer.position.value;
                layer.anchorPoint.setValue(originalAnchor.length > 2 ? [target[0], target[1], originalAnchor[2]] : target);
                layer.position.setValue([
                    originalPosition[0] + linear[0] * dx + linear[1] * dy,
                    originalPosition[1] + linear[4] * dx + linear[5] * dy,
                    (originalPosition[2] || 0) + linear[8] * dx + linear[9] * dy
                ]);
            }

            if (skipped > 0) {
                report("warning", skipped + " layer(s) seen edge-on or at zero scale kept their anchor point.");
            }
            return "success";
        } catch (e) {
            report("error", "Error moving anchor point: " + e.toString());
            return "error";
        } finally {
            // One end per begin, guaranteed even if a handler above throws.
            if (undoStarted) {
                try {
                    app.endUndoGroup();
                } catch (endErr) {}
            }
        }
    } else {
        report("warning", "Please select at least one layer in the active composition.");
        return "error";
    }
}

// Función auxiliar para convertir grados a radianes
function degreesToRadians(degrees) {
    return degrees * Math.PI / 180;
}

// Función para resetear el punto de anclaje
function resetAnchorPoint() {
    var undoStarted = false;
    var activeItem = app.project.activeItem;
    if (activeItem && activeItem instanceof CompItem && activeItem.selectedLayers.length > 0) {
        app.beginUndoGroup("Reset Anchor Point");
        undoStarted = true;
        
        try {
            var selectedLayers = activeItem.selectedLayers;
            
            for (var i = 0; i < selectedLayers.length; i++) {
                var layer = selectedLayers[i];
                
                // Obtener el rectángulo de origen en el tiempo actual de la composición
                var rect = layer.sourceRectAtTime(activeItem.time, false);
                
                // Obtener las propiedades actuales de la capa
                var originalAnchor = layer.anchorPoint.value;
                var originalPosition = layer.position.value;
                var originalScale = layer.scale.value;
                var originalRotation = 0;
                
                // Obtener la rotación si existe
                if (layer.rotation) {
                    originalRotation = layer.rotation.value;
                } else if (layer.transform.rotation) {
                    originalRotation = layer.transform.rotation.value;
                }
                
                // Calcular el centro
                var centerX = rect.left + rect.width / 2;
                var centerY = rect.top + rect.height / 2;
                
                // Calcular el cambio en el punto de anclaje
                var deltaX = centerX - originalAnchor[0];
                var deltaY = centerY - originalAnchor[1];
                
                // Calcular la nueva posición compensando el cambio de ancla
                // Teniendo en cuenta la escala y rotación de la capa
                var scaleFactorX = originalScale[0] / 100;
                var scaleFactorY = originalScale[1] / 100;
                
                // Convertir rotación a radianes
                var rotationRadians = degreesToRadians(originalRotation);
                
                // Calcular el desplazamiento compensando escala y rotación
                var compensatedDeltaX, compensatedDeltaY;
                
                if (Math.abs(originalRotation) < 0.001) {
                    // Sin rotación, solo aplicar escala
                    compensatedDeltaX = deltaX * scaleFactorX;
                    compensatedDeltaY = deltaY * scaleFactorY;
                } else {
                    // Con rotación, aplicar transformación completa
                    var scaledDeltaX = deltaX * scaleFactorX;
                    var scaledDeltaY = deltaY * scaleFactorY;
                    
                    compensatedDeltaX = scaledDeltaX * Math.cos(rotationRadians) - scaledDeltaY * Math.sin(rotationRadians);
                    compensatedDeltaY = scaledDeltaX * Math.sin(rotationRadians) + scaledDeltaY * Math.cos(rotationRadians);
                }
                
                // Calcular la nueva posición
                var newPosition = [
                    originalPosition[0] + compensatedDeltaX,
                    originalPosition[1] + compensatedDeltaY,
                    originalPosition[2] || 0
                ];
                
                // Mover el punto de anclaje al centro
                layer.anchorPoint.setValue([centerX, centerY]);
                
                // Compensar la posición
                layer.position.setValue(newPosition);
            }
            
            return "success";
        } catch (e) {
            report("error", "Error resetting anchor point: " + e.toString());
            return "error";
        } finally {
            // One end per begin, guaranteed even if a handler above throws.
            if (undoStarted) {
                try {
                    app.endUndoGroup();
                } catch (endErr) {}
            }
        }
    } else {
        report("warning", "Please select at least one layer in the active composition.");
        return "error";
    }
}

// Handle positions as fractions of the box width and height.
var ANCHOR_HANDLES = {
    topLeft: [0, 0], top: [0.5, 0], topRight: [1, 0],
    left: [0, 0.5], center: [0.5, 0.5], right: [1, 0.5],
    bottomLeft: [0, 1], bottom: [0.5, 1], bottomRight: [1, 1]
};

/**
 * Union of the layers' source rects at `time`, in comp coordinates.
 *
 * Built from the transform values instead of toComp(): reading toComp() from a script means
 * adding a temporary expression to the project and removing it again. 3D layers are
 * projected without the camera, so the box is exact only for 2D layers and for 3D layers
 * facing a default camera.
 */
function calculateLayersBounds(layers, time) {
    var bounds = {
        left: Number.POSITIVE_INFINITY,
        top: Number.POSITIVE_INFINITY,
        right: Number.NEGATIVE_INFINITY,
        bottom: Number.NEGATIVE_INFINITY,
        width: 0,
        height: 0
    };

    for (var i = 0; i < layers.length; i++) {
        var rect = layers[i].sourceRectAtTime(time, false);
        var m = layerToCompMatrix(layers[i], time);
        var xs = [rect.left, rect.left + rect.width];
        var ys = [rect.top, rect.top + rect.height];
        for (var cx = 0; cx < 2; cx++) {
            for (var cy = 0; cy < 2; cy++) {
                var x = m[0] * xs[cx] + m[1] * ys[cy] + m[3];
                var y = m[4] * xs[cx] + m[5] * ys[cy] + m[7];
                bounds.left = Math.min(bounds.left, x);
                bounds.top = Math.min(bounds.top, y);
                bounds.right = Math.max(bounds.right, x);
                bounds.bottom = Math.max(bounds.bottom, y);
            }
        }
    }

    bounds.width = bounds.right - bounds.left;
    bounds.height = bounds.bottom - bounds.top;

    return bounds;
}

// Affine transforms are 3x4 row-major arrays: [a b c tx, d e f ty, g h i tz].
function affineMultiply(m, n) {
    var r = [];
    for (var row = 0; row < 3; row++) {
        for (var col = 0; col < 4; col++) {
            var v = m[row * 4] * n[col] + m[row * 4 + 1] * n[4 + col] + m[row * 4 + 2] * n[8 + col];
            r.push(col === 3 ? v + m[row * 4 + 3] : v);
        }
    }
    return r;
}

function rotationAffine(axis, degrees) {
    var c = Math.cos(degreesToRadians(degrees));
    var s = Math.sin(degreesToRadians(degrees));
    if (axis === "x") return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0];
    if (axis === "y") return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0];
    return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0];
}

/**
 * Layer space to parent space at `time`. After Effects applies, in this order: anchor,
 * scale, rotation Z, Y and X, orientation Z, Y and X, then position.
 */
function layerMatrix(layer, time) {
    var tr = layer.transform;
    // Not `instanceof AVLayer`: text and shape layers fail that test in ExtendScript.
    var av = !(layer instanceof CameraLayer || layer instanceof LightLayer);
    // Cameras and lights have no scale, and their "ADBE Anchor Point" is the point of interest.
    var a = av ? tr.property("ADBE Anchor Point").valueAtTime(time, false) : [0, 0, 0];
    var s = av ? tr.property("ADBE Scale").valueAtTime(time, false) : [100, 100, 100];
    var p = tr.property("ADBE Position").valueAtTime(time, false);

    var m = [1, 0, 0, -a[0], 0, 1, 0, -a[1], 0, 0, 1, -(a[2] || 0)];
    m = affineMultiply([s[0] / 100, 0, 0, 0, 0, s[1] / 100, 0, 0, 0, 0, (s.length > 2 ? s[2] : 100) / 100, 0], m);
    m = affineMultiply(rotationAffine("z", tr.property("ADBE Rotate Z").valueAtTime(time, false)), m);
    if (!av || layer.threeDLayer) {
        var o = tr.property("ADBE Orientation").valueAtTime(time, false);
        m = affineMultiply(rotationAffine("y", tr.property("ADBE Rotate Y").valueAtTime(time, false)), m);
        m = affineMultiply(rotationAffine("x", tr.property("ADBE Rotate X").valueAtTime(time, false)), m);
        m = affineMultiply(rotationAffine("z", o[2]), m);
        m = affineMultiply(rotationAffine("y", o[1]), m);
        m = affineMultiply(rotationAffine("x", o[0]), m);
    }
    m[3] += p[0];
    m[7] += p[1];
    m[11] += p[2] || 0;
    return m;
}

function layerToCompMatrix(layer, time) {
    var m = layerMatrix(layer, time);
    for (var parent = layer.parent; parent; parent = parent.parent) {
        m = affineMultiply(layerMatrix(parent, time), m);
    }
    return m;
}

/**
 * The layer-space point at depth z that lands on comp point (x, y), or null when the layer is
 * edge-on or scaled to zero and no such single point exists.
 */
function compToLayerPlane(m, x, y, z) {
    var det = m[0] * m[5] - m[1] * m[4];
    if (Math.abs(det) < 1e-9) return null;
    var rx = x - m[3] - m[2] * z;
    var ry = y - m[7] - m[6] * z;
    return [(rx * m[5] - m[1] * ry) / det, (m[0] * ry - m[4] * rx) / det];
}

/**
 * What the panel's tools would act on right now: the active comp and its selected layers.
 *
 * Read-only on purpose. It runs whenever the pointer enters the panel, so it opens no undo
 * group, creates nothing and reads each property once. Every field is optional on the
 * panel side: a failure here must leave the tools working as if nothing were known.
 */
function getContext() {
    // An empty answer means "unknown" to the panel, which then blocks nothing. A partial
    // answer would read as "no comp, no layers" and disable the tools.
    try {
        return readContext();
    } catch (e) {
        return "";
    }
}

function readContext() {
    var out = { comp: null, layers: 0 };
    var item = app.project ? app.project.activeItem : null;
    if (!item || !(item instanceof CompItem)) return JSON.stringify(out);

    out.comp = { name: item.name, width: item.width, height: item.height, fps: item.frameRate };
    var selected = item.selectedLayers;
    out.layers = selected.length;
    out.layersWithFrames = 0;
    for (var i = 0; i < selected.length; i++) {
        if (twixtorHasFrames(selected[i])) out.layersWithFrames++;
    }
    if (selected.length === 0) return JSON.stringify(out);

    var first = selected[0];
    out.layer = { name: first.name, duration: first.outPoint - first.inPoint, kind: layerKind(first) };
    try {
        // Only footage and precomps have a frame rate worth copying into Twixtor.
        var kind = out.layer.kind;
        if ((kind === "footage" || kind === "precomp") && first.source.frameRate) {
            out.layer.fps = first.source.frameRate;
        }
    } catch (e) {}

    try {
        // Where the anchor sits in the only selected layer, for the marker in the panel.
        if (selected.length === 1) {
            var rect = first.sourceRectAtTime(item.time, false);
            if (rect.width > 0 && rect.height > 0) {
                var anchor = first.anchorPoint.value;
                out.anchor = {
                    x: (anchor[0] - rect.left) / rect.width,
                    y: (anchor[1] - rect.top) / rect.height
                };
            }
        }
    } catch (e) {
        // Cameras, lights and nulls have no source rect worth drawing.
    }
    return JSON.stringify(out);
}

/** What a layer is, so the panel can name it and know which tools make sense for it. */
function layerKind(layer) {
    if (layer instanceof CameraLayer) return "camera";
    if (layer instanceof LightLayer) return "light";
    if (layer.nullLayer) return "null";
    if (layer.adjustmentLayer) return "adjustment";
    if (layer instanceof TextLayer) return "text";
    if (layer instanceof ShapeLayer) return "shape";
    var source = layer.source;
    if (source instanceof CompItem) return "precomp";
    if (source instanceof FootageItem && source.mainSource instanceof SolidSource) return "solid";
    return "footage";
}

/**
 * Pairs an action's result with the context it leaves behind, so the panel learns both
 * from the evalScript that ran the action instead of paying for a second one. The panel
 * calls it as withContext(ns.someAction(...)): the action runs first, as an argument.
 */
function withContext(result) {
    return JSON.stringify({
        r: (result === undefined || result === null) ? "" : String(result),
        c: getContext()
    });
}

// Función modificada para guardar los módulos de salida
function saveOutputModules(modules) {
    try {
        var scriptPath = getScriptPath();
        if (!scriptPath) return false;
        
        var jsonFile = new File(scriptPath + "/outputModules.json");
        
        if (jsonFile.open('w')) {
            // Usar JSON.stringify con indentación para mejor legibilidad
            jsonFile.write(JSON.stringify(modules, null, 2));
            jsonFile.close();
            return true;
        } else {
            throw new Error("Cannot write to file: " + jsonFile.fsName);
        }
    } catch (e) {
        report("error", "Error saving output modules: " + e.toString());
        return false;
    }
}

// Función modificada para cargar los módulos de salida
function loadOutputModules() {
    try {
        var scriptPath = getScriptPath();
        if (!scriptPath) return null;
        
        var jsonFile = new File(scriptPath + "/outputModules.json");
        if (!jsonFile.exists) {
            return null;
        }
        
        if (jsonFile.open('r')) {
            var content = jsonFile.read();
            jsonFile.close();
            
            if (content) {
                return content; // Devolver el contenido como string para procesarlo en JS
            }
        }
        return null;
    } catch (e) {
        report("error", "Error loading output modules: " + e.toString());
        return null;
    }
}

// Función modificada para obtener los módulos de salida
function getOutputModules() {
    var outputModules = ["Select Output Module..."];
    var activeComp = app.project.activeItem;
    var undoStarted = false;
    var tempComp = null;
    var tempRenderQueueItem = null;
    
    try {
        app.beginUndoGroup("Get Output Modules");
        undoStarted = true;
        
        tempComp = app.project.items.addComp("temp", 100, 100, 1, 1, 30);
        tempRenderQueueItem = app.project.renderQueue.items.add(tempComp);
        var templates = tempRenderQueueItem.outputModule(1).templates;
        
        for (var i = 0; i < templates.length; i++) {
            if (!templates[i].toString().match(/^_HIDDEN/)) {
                outputModules.push(templates[i]);
            }
        }

        // Guardar los módulos en el archivo JSON
        saveOutputModules(outputModules);
        
        return JSON.stringify(outputModules); // Devolver como JSON string
        
    } catch (e) {
        report("error", "Error getting output modules: " + e.toString());
        return JSON.stringify(["Select Output Module..."]); // Devolver al menos la opción por defecto
    } finally {
        if (tempRenderQueueItem) {
            try {
                tempRenderQueueItem.remove();
            } catch (e) {}
        }

        if (tempComp) {
            try {
                tempComp.remove();
            } catch (e) {}
        }

        if (activeComp) {
            try {
                activeComp.openInViewer();
            } catch (e) {}
        }

        if (undoStarted) {
            try {
                app.endUndoGroup();
            } catch (e) {}
        }
    }
}

// Función para añadir a la cola de render
function addToRenderQueue(selectedTemplate, autoRender) {
    var activeItem = app.project.activeItem;
    
    // Verificar si hay una composición activa
    if (!activeItem || !(activeItem instanceof CompItem)) {
        report("warning", "Please select a composition first.");
        return "no_comp";
    }

    // Verificar si se ha seleccionado un módulo de salida válido
    if (selectedTemplate === "Select Output Module...") {
        report("warning", "Please select an output module from the list.");
        return "invalid_module";
    }

    // Ejecutar el comando nativo de "Add to Render Queue"
    app.executeCommand(3984);

    // Obtener el último item añadido a la cola de render
    var renderQueueItem = app.project.renderQueue.items[app.project.renderQueue.numItems];
    var outputModule = renderQueueItem.outputModule(1);

    try {
        // Aplicar el template seleccionado
        outputModule.applyTemplate(selectedTemplate);

        // Determinar la extensión y el filtro basado en el formato de salida actual
        var fileExtension = ".mov"; // Por defecto
        var fileFilter = "All Files:*.*";
        
        // Obtener el formato actual del módulo de salida
        var outputFormat = outputModule.getSettings().Format;
        
        // Configurar la extensión y filtro según el formato
        if (outputFormat.indexOf("H.264") !== -1 || outputFormat.indexOf("H264") !== -1) {
            fileExtension = ".mp4";
            fileFilter = "MP4:*.mp4";
        } else if (outputFormat.indexOf("QuickTime") !== -1) {
            fileExtension = ".mov";
            fileFilter = "QuickTime:*.mov";
        } else if (outputFormat.indexOf("AVI") !== -1) {
            fileExtension = ".avi";
            fileFilter = "AVI:*.avi";
        } else if (outputFormat.indexOf("PNG") !== -1) {
            fileExtension = ".png";
            fileFilter = "PNG Sequence:*.png";
        } else if (outputFormat.indexOf("JPEG") !== -1) {
            fileExtension = ".jpg";
            fileFilter = "JPEG Sequence:*.jpg";
        }

        // Asegurarse de que el usuario seleccione la ubicación de salida
        var defaultFileName = activeItem.name.replace(/[\\\/:*\?"<>|]/g, "_");
        var suggestedPath = Folder.desktop.fsName + "/" + defaultFileName + fileExtension;
        var outputFile = new File(suggestedPath);
        outputFile = outputFile.saveDlg(
            "Save output as",
            fileFilter
        );
        
        if (outputFile != null) {
            outputModule.file = outputFile;
            
            // Iniciar render automático si el checkbox está marcado
            if (autoRender) {
                app.project.renderQueue.render();
            }
            return "success";
        } else {
            // Si el usuario cancela el diálogo de guardar, eliminar el item de la cola
            renderQueueItem.remove();
            return "cancelled";
        }
    } catch (e) {
        report("error", "Error applying output module: " + e.toString());
        renderQueueItem.remove();
        return "error";
    }
}

// Función para mostrar la ubicación de los ajustes
function showSettingsLocation() {
    var scriptPath = getScriptPath();
    if (scriptPath) {
        var jsonFile = new File(scriptPath + "/outputModules.json");
        try {
            if ($.os.indexOf("Windows") !== -1) {
                system.callSystem('explorer /select,"' + jsonFile.fsName + '"');
            } else {
                system.callSystem('open -R "' + jsonFile.fsName + '"');
            }
            return "success";
        } catch (e) {
            report("error", "Could not open settings location.");
            return "error";
        }
    }
    return "error";
}

// Función para visitar el sitio web
function visitWebsite() {
    var url = "https://donyaep.vercel.app/"; // URL del sitio web
    try {
        if ($.os.indexOf("Windows") !== -1) {
            system.callSystem('cmd /c "start ' + url + '"');
        } else {
            system.callSystem('open "' + url + '"');
        }
        return "success";
    } catch (e) {
        report("error", "Error opening URL: " + e.toString());
        return "error";
    }
}

// Función para crear setup personalizado
function createCustomSetup(settingsJSON) {
    var settings;
    var undoStarted = false;
    
    try {
        // Parse the JSON if it's a string
        if (typeof settingsJSON === 'string') {
            settings = parseJSON(settingsJSON);
        } else {
            settings = settingsJSON;
        }
        
        app.beginUndoGroup("Create Custom Setup");
        undoStarted = true;
        
        // Calculate total duration in seconds
        var totalSeconds = (settings.hours * 3600) + (settings.minutes * 60) + settings.seconds;
        
        // Create custom folders
        var folders = settings.folders;
        var createdFolders = {};

        for (var i = 0; i < folders.length; i++) {
            var folderName = folders[i];
            if (!folderName || folderName === "") continue;
            
            var existingFolder = null;
            for (var j = 1; j <= app.project.numItems; j++) {
                if ((app.project.item(j) instanceof FolderItem) && (app.project.item(j).name === folderName)) {
                    existingFolder = app.project.item(j);
                    break;
                }
            }
            if (!existingFolder) {
                createdFolders[folderName] = app.project.items.addFolder(folderName);
            } else {
                createdFolders[folderName] = existingFolder;
            }
        }

        // Create compositions with custom names and folder assignments if provided
        for (var k = 1; k <= settings.numComps; k++) {
            // Use custom name if available, otherwise use default
            var compName = settings.compNames && settings.compNames[k-1] 
                ? settings.compNames[k-1] 
                : "Comp " + k;
                
            var compExists = false;
            for (var n = 1; n <= app.project.numItems; n++) {
                if ((app.project.item(n) instanceof CompItem) && (app.project.item(n).name === compName)) {
                    compExists = true;
                    break;
                }
            }
            
            if (!compExists) {
                var newComp = app.project.items.addComp(
                    compName,
                    settings.width,
                    settings.height,
                    1,
                    totalSeconds,
                    settings.fps
                );
                
                // Assign to folder if specified
                if (settings.compFolders && settings.compFolders[k-1] !== "") {
                    var folderName = settings.compFolders[k-1];
                    if (createdFolders[folderName]) {
                        newComp.parentFolder = createdFolders[folderName];
                    }
                }
            }
        }

        report("success", "Custom setup created successfully!");
        return "success";
    } catch (e) {
        report("error", "Error creating custom setup: " + e.toString());
        return "error";
    } finally {
        if (undoStarted) {
            try {
                app.endUndoGroup();
            } catch (e) {}
        }
    }
}

// Función para cargar presets guardados
function loadPresets() {
    try {
        var scriptPath = getScriptPath();
        if (!scriptPath) return "{}";
        
        var presetsFile = new File(scriptPath + "/projectPresets.json");
        if (!presetsFile.exists) {
            // If file doesn't exist, create an empty one with proper formatting
            presetsFile.open('w');
            presetsFile.write("{}");
            presetsFile.close();
            return "{}";
        }
        
        presetsFile.open('r');
        var content = presetsFile.read();
        presetsFile.close();
        
        if (!content || content === "") {
            return "{}";
        }
        
        // Validate JSON before returning
        try {
            parseJSON(content);
            return content;
        } catch (e) {
            report("error", "Invalid JSON in presets file. Creating a new one.");
            presetsFile.open('w');
            presetsFile.write("{}");
            presetsFile.close();
            return "{}";
        }
    } catch (e) {
        report("error", "Error loading presets: " + e.toString());
        return "{}";
    }
}

// Función para guardar un preset
function savePreset(presetName, settings) {
    try {
        var scriptPath = getScriptPath();
        if (!scriptPath) return false;
        
        // Load existing presets as an object
        var presetsContent = loadPresets();
        var presets = {};
        
        try {
            presets = parseJSON(presetsContent);
        } catch (e) {
            // If parsing fails, start with an empty object
            presets = {};
        }
        
        // Add or update the preset
        presets[presetName] = settings;
        
        // Save the updated file with proper formatting
        var presetsFile = new File(scriptPath + "/projectPresets.json");
        presetsFile.open('w');
        presetsFile.write(JSON.stringify(presets, null, 2)); // Use 2 spaces for indentation
        presetsFile.close();
        
        report("success", "Preset '" + presetName + "' saved successfully!");
        return true;
    } catch (e) {
        report("error", "Error saving preset: " + e.toString());
        return false;
    }
}

// Función para actualizar la lista de presets en el DropDownList
function updatePresetList(dropDown) {
    try {
        var presets = loadPresets();
        
        // Limpiar la lista actual
        dropDown.removeAll();
        
        // Añadir opción por defecto
        dropDown.add('item', 'Select Preset...');
        
        // Añadir presets guardados
        if (presets) {
            for (var presetName in presets) {
                if (presets.hasOwnProperty(presetName)) {
                    dropDown.add('item', presetName);
                }
            }
        }
        
        // Seleccionar la primera opción
        dropDown.selection = 0;
        
    } catch (e) {
        report("error", "Error updating preset list: " + e.toString());
    }
}

// Función para cargar los valores de un preset
function loadPresetValues(presetName, panel) {
    try {
        var presets = loadPresets();
        if (!presets || !presets[presetName]) return;
        
        var settings = presets[presetName];
        
        // Actualizar valores en la interfaz
        panel.dimensionsGroup.widthInput.text = settings.width;
        panel.dimensionsGroup.heightInput.text = settings.height;
        panel.durationGroup.fpsGroup.fpsInput.text = settings.fps;
        
        // Actualizar FPS en la lista desplegable si coincide con un valor preestablecido
        var fpsList = panel.durationGroup.fpsGroup.fpsList;
        fpsList.selection = 0; // Reset selection
        for (var i = 0; i < fpsList.items.length; i++) {
            if (fpsList.items[i].text === settings.fps.toString()) {
                fpsList.selection = i;
                break;
            }
        }
        
        panel.durationGroup.timeGroup.hoursInput.text = settings.hours || "0";
        panel.durationGroup.timeGroup.minutesInput.text = settings.minutes || "0";
        panel.durationGroup.timeGroup.secondsInput.text = settings.seconds || "0";
        panel.compsGroup.compsInput.text = settings.numComps;
        panel.foldersGroup.foldersInput.text = settings.folders.join('\n');
        panel.savePresetGroup.presetNameInput.text = presetName;
        
    } catch (e) {
        report("error", "Error loading preset values: " + e.toString());
    }
}

// Función para eliminar un preset
function deletePreset(presetName) {
    try {
        var scriptPath = getScriptPath();
        if (!scriptPath) return;
        
        var presetsFile = new File(scriptPath + "/projectPresets.json");
        if (!presetsFile.exists) return;
        
        // Cargar presets existentes
        presetsFile.open('r');
        var content = presetsFile.read();
        presetsFile.close();
        
        var presets = parseJSON(content);
        
        // Eliminar el preset seleccionado
        if (presets.hasOwnProperty(presetName)) {
            delete presets[presetName];
            
            // Guardar los presets actualizados
            presetsFile.open('w');
            presetsFile.write(JSON.stringify(presets, null, 2));
            presetsFile.close();
            
            report("success", "Preset '" + presetName + "' deleted successfully!");
            return true;
        }
        
        return false;
    } catch (e) {
        report("error", "Error deleting preset: " + e.toString());
        return false;
    }
}

// Función para mostrar la ubicación de los presets
function showPresetsLocation() {
    var scriptPath = getScriptPath();
    if (scriptPath) {
        var jsonFile = new File(scriptPath + "/projectPresets.json");
        try {
            if ($.os.indexOf("Windows") !== -1) {
                system.callSystem('explorer /select,"' + jsonFile.fsName + '"');
            } else {
                system.callSystem('open -R "' + jsonFile.fsName + '"');
            }
            return "success";
        } catch (e) {
            report("error", "Could not open presets location.");
            return "error";
        }
    }
    return "error";
}

// Nueva función para crear carpetas y composiciones por defecto
function createDefaultSetup(aspectRatio) {
    var undoStarted = false;
    
    try {
        app.beginUndoGroup("Create Default Setup");
        undoStarted = true;

        // Definir dimensiones según aspect ratio
        var compWidth, compHeight;
        if (aspectRatio === "16:9") {
            compWidth = 1920;
            compHeight = 1080;
        } else if (aspectRatio === "1:1") {
            compWidth = 1080;
            compHeight = 1080;
        } else if (aspectRatio === "4:3") {
            compWidth = 1440;
            compHeight = 1080;
        } else {
            report("warning", "Aspect ratio not supported.");
            return "invalid_ratio";
        }

        // Crear carpetas
        var folders = ["Comps", "Main Comps", "Materials", "Clips", "Episodes"];
        var createdFolders = {};

        for (var i = 0; i < folders.length; i++) {
            var folderName = folders[i];
            var existingFolder = null;
            for (var j = 1; j <= app.project.numItems; j++) {
                if ((app.project.item(j) instanceof FolderItem) && (app.project.item(j).name === folderName)) {
                    existingFolder = app.project.item(j);
                    break;
                }
            }
            if (!existingFolder) {
                createdFolders[folderName] = app.project.items.addFolder(folderName);
            } else {
                createdFolders[folderName] = existingFolder;
            }
        }

        // Seleccionar la carpeta Main Comps para las composiciones principales
        var mainCompsFolder = createdFolders["Main Comps"];

        // Crear composiciones principales
        var mainCompsToCreate = ["Comp 1", "Comp 2", "Comp 3"];
        for (var m = 0; m < mainCompsToCreate.length; m++) {
            var compName = mainCompsToCreate[m];
            // Verificar si ya existe una composición con este nombre
            var compExists = false;
            for (var n = 1; n <= app.project.numItems; n++) {
                if ((app.project.item(n) instanceof CompItem) && (app.project.item(n).name === compName)) {
                    compExists = true;
                    break;
                }
            }
            if (!compExists) {
                var newComp = app.project.items.addComp(compName, compWidth, compHeight, 1, 60, 30);
                newComp.parentFolder = mainCompsFolder;
            }
        }

        report("success", "Default setup created with aspect ratio: " + aspectRatio);
        return "success";
    } catch (e) {
        report("error", "Error creating default setup: " + e.toString());
        return "error";
    } finally {
        if (undoStarted) {
            try {
                app.endUndoGroup();
            } catch (e) {}
        }
    }
}


exports.getScriptPath = getScriptPath;
exports.parseJSON = parseJSON;
exports.getTwixtorInfo = getTwixtorInfo;
exports.precomposeAndApplyTwixtor = precomposeAndApplyTwixtor;
exports.moveAnchorPoint = moveAnchorPoint;
exports.degreesToRadians = degreesToRadians;
exports.resetAnchorPoint = resetAnchorPoint;
exports.calculateLayersBounds = calculateLayersBounds;
exports.getContext = getContext;
exports.withContext = withContext;
exports.saveOutputModules = saveOutputModules;
exports.loadOutputModules = loadOutputModules;
exports.getOutputModules = getOutputModules;
exports.addToRenderQueue = addToRenderQueue;
exports.showSettingsLocation = showSettingsLocation;
exports.visitWebsite = visitWebsite;
exports.createCustomSetup = createCustomSetup;
exports.loadPresets = loadPresets;
exports.savePreset = savePreset;
exports.updatePresetList = updatePresetList;
exports.loadPresetValues = loadPresetValues;
exports.deletePreset = deletePreset;
exports.showPresetsLocation = showPresetsLocation;
exports.createDefaultSetup = createDefaultSetup;
// Both are part of the bridge rather than tools: the panel wraps every call in envelope(),
// and uses report() to surface a throw that escaped a tool's own try/catch.
exports.envelope = envelope;
exports.report = report;
})(donyToolsNamespace);
