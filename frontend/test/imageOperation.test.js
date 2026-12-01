import test from "node:test";
import assert from "node:assert/strict";
import { classifyImageIntent, classifyImageOperation } from "../src/utils/imageOperation.js";

test("new image requests route to generation, even in an image-rich conversation", () => {
  for (const prompt of [
    "Generate image of a hunter 350.",
    "Generate a realistic image of Royal Enfield Hunter 350.",
    "Generate a realistic Royal Enfield Hunter 350 parked on a mountain road.",
    "Hey NVIDIA, generate a image of my bike",
    "Create a new image based on the last image.",
    "Make a realistic image of a futuristic city.",
    "Draw a mountain landscape.",
  ]) {
    assert.equal(classifyImageOperation(prompt, { hasConversationImage: true, hasUploadedImage: true }), "generate", prompt);
  }
});

test("editing requires a source image and prefers an uploaded image", () => {
  assert.equal(classifyImageOperation("Change background to white", { hasUploadedImage: true }), "edit");
  assert.equal(classifyImageOperation("Remove the background", { hasUploadedImage: true }), "edit");
  assert.equal(classifyImageOperation("Make this photo look realistic", { hasConversationImage: true }), "edit");
  assert.equal(classifyImageOperation("Change background to white"), "edit_missing_source");
  assert.equal(classifyImageOperation("Change this image"), "edit_missing_source");
});

test("ordinary image questions stay on the selected text provider", () => {
  assert.equal(classifyImageOperation("Explain what a Hunter 350 is."), "text");
  assert.equal(classifyImageOperation("Explain how image generation works."), "text");
  assert.equal(classifyImageOperation("Explain this image."), "text");
  assert.equal(classifyImageOperation("Add two and three.", { hasConversationImage: true }), "text");
});

test("natural visual creation requests generate images without an explicit generate verb", () => {
  for (const prompt of [
    "I want a black background with the same person",
    "Imagine a Royal Enfield Hunter 350 parked in the mountains",
    "Create something with a futuristic aesthetic",
    "I need a poster for my college event",
    "I want a cinematic photo of a Hunter 350 in the mountains with a black background",
    "I want a professional portrait with a black background.",
    "Create a cinematic mountain landscape.",
    "Make a poster for my college event.",
    "Generate an image with these colors, dimensions and composition.",
  ]) {
    assert.equal(classifyImageOperation(prompt), "generate", prompt);
  }
});

test("standalone descriptive visual briefs route to generation without action keywords", () => {
  const motorcycleBrief = "A hyper-realistic photographic capture of a matte-black roadster motorcycle parked on a quiet hill road at sunrise. The bike features a sleek, uniform matte-black finish with subtle chrome accents on the exhaust and handlebars, parked slightly angled on a compacted gravel shoulder. Soft natural sunrise light gently bathes the scene, casting warm golden highlights on the bike's curves and long, soft shadows across the road. Light mist or dawn fog lingers in the valleys behind, and rolling hills with sparse vegetation frame the background. The sky displays a gradient of soft oranges, pinks, and deep blues. Sharp focus on the motorcycle, shallow depth of field separating it from the surroundings, realistic color grading, high dynamic range, and authentic outdoor photography style. No text, logos, or watermarks.";
  const prompts = [
    motorcycleBrief,
    "A cinematic portrait of a young man standing in the rain.",
    "A futuristic city with flying cars, neon lights and skyscrapers.",
    "A premium product photograph of a perfume bottle on a marble surface.",
    "A 3D render of a modern gaming setup.",
    "A beautiful landscape with mountains, rivers and clouds.",
    "Warm amber cafe lights glowing through rain-streaked glass windows at dusk, a freshly poured espresso cup sitting on a dark oak table beside a steaming ceramic teapot, soft reflections on wet pavement outside, shallow depth of field, natural film grain, no text or watermarks.",
  ];

  for (const prompt of prompts) {
    assert.equal(classifyImageOperation(prompt), "generate", prompt);
  }
  assert.equal(classifyImageOperation(motorcycleBrief, { hasConversationImage: true }), "generate");
});

test("the cafe brief is classified the same with or without an explicit generation prefix", () => {
  const cafeBrief = "Warm amber cafe lights glowing through rain-streaked glass windows at dusk, a freshly poured espresso cup sitting on a dark oak table beside a steaming ceramic teapot, soft reflections on wet pavement outside, shallow depth of field, natural film grain, no text or watermarks.";
  assert.equal(classifyImageIntent(cafeBrief), "IMAGE_GENERATION");
  assert.equal(classifyImageIntent(`Generate an image of ${cafeBrief}`), "IMAGE_GENERATION");
  assert.equal(classifyImageOperation(cafeBrief), "generate");
});

test("intent classifier distinguishes creation, editing, analysis and text", () => {
  assert.equal(classifyImageIntent("A cinematic photograph of a black motorcycle at sunrise with golden light and shallow depth of field."), "IMAGE_GENERATION");
  assert.equal(classifyImageIntent("A quiet mountain lake at dawn, reflected peaks, drifting mist and soft golden light."), "IMAGE_GENERATION");
  assert.equal(classifyImageIntent("A premium product photograph of a perfume bottle on a marble surface with soft studio lighting."), "IMAGE_GENERATION");
  assert.equal(classifyImageIntent("What is shown in this uploaded photograph?", { hasUploadedImage: true }), "IMAGE_ANALYSIS");
  assert.equal(classifyImageIntent("Remove the background from this uploaded photo.", { hasUploadedImage: true }), "IMAGE_EDIT");
  assert.equal(classifyImageIntent("What makes photography look cinematic?"), "TEXT");
  assert.equal(classifyImageIntent("Explain how image generation works."), "TEXT");
  assert.equal(classifyImageIntent("Improve this image-generation prompt."), "TEXT");
  assert.equal(classifyImageIntent("How do I set up a camera for a portrait?"), "TEXT");
});

test("visual analysis and image-generation discussion remain text requests", () => {
  assert.equal(classifyImageOperation("What is happening in this image?", { hasUploadedImage: true }), "text");
  assert.equal(classifyImageOperation("Analyze this image and tell me what is in it.", { hasUploadedImage: true }), "text");
  assert.equal(classifyImageOperation("How does image generation work?"), "text");
  assert.equal(classifyImageOperation("Describe a cinematic portrait of a person in the rain."), "text");
});
