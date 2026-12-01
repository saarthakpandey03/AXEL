const IMAGE_TERMS = "image|picture|photo|photograph|illustration|artwork|wallpaper|logo|landscape|portrait|painting|sketch|poster|graphic|visual|background|cinematic|motorcycle|motorbike|bike|vehicle|headshot";

const explanatoryLead = /^(?:please\s+)?(?:what|why|how|when|where|who|explain|tell me|describe|discuss|compare|improve this (?:image[- ]generation )?prompt)\b/i;
const textTaskLead = /^(?:please\s+)?(?:can|could|would)\s+you\s+(?:explain|describe|analyze|identify|summarize|discuss|compare|write|draft|tell me)\b|^(?:please\s+)?(?:explain|analyze|identify|summarize|discuss|compare|write|draft|tell me)\b/i;
const imageReference = /\b(?:this|that|these|those|same|uploaded|attached|previous|last|above|existing)\b.{0,50}\b(?:image|picture|photo|file|attachment)\b|\b(?:this|that)\s+(?:image|picture|photo)\b/i;
const editAction = /\b(?:edit|modify|change|remove|erase|replace|improve|enhance|upscale|retouch|recolor|restyle|transform|crop|blur|sharpen)\b/i;
const imageEditSubject = /\b(?:image|picture|photo|background|face|person|people|clothes|outfit|hair|sky|lighting|quality|resolution|style|object|item|tree|building|shadow|color|colour|text)\b/i;
const addToImage = /\badd\b.{0,60}\b(?:to|in|into|onto)\s+(?:this|that|the|attached|uploaded)?\s*(?:image|picture|photo|background)\b/i;
const explicitGeneration = new RegExp(`\\b(?:generate|create|draw|illustrate|render|design|paint)\\b.{0,120}\\b(?:${IMAGE_TERMS}|art|scene|something|royal enfield|hunter ?350)\\b`, "i");
const explicitMakeImage = new RegExp(`\\bmake\\b.{0,80}\\b(?:${IMAGE_TERMS}|art|scene)\\b`, "i");
const visualOutputIntent = /\b(?:i want|imagine|make me|show me|need|looking for|create something)\b.{0,120}\b(?:black background|white background|cinematic|futuristic|professional|poster|wallpaper|portrait|landscape|logo|photograph|photo|visual|artwork|illustration|mountains|lighting|aesthetic|same person)\b/i;

// These signal groups describe the structure of an image brief rather than relying
// on a single command word. Each group contributes evidence that a standalone
// scene description is intended as a visual output request.
const visualSubjects = /\b(?:person|man|woman|people|face|portrait|headshot|cafe|café|coffee shop|espresso|coffee|teapot|cup|mug|table|window|glass|city|skyline|landscape|mountain|mountains|peak|peaks|lake|river|rivers|ocean|sea|forest|road|roadster|motorcycle|motorbike|bike|vehicle|car|product|perfume|bottle|gaming setup|room|building|architecture|animal|cat|dog|bird|flower|tree|poster|logo|scene|sunrise|sunset|rain|pavement|street|house|food|dish|jewelry|shoes|dress|chair|sofa|plant|boat|ship|cloud|clouds)\b/gi;
const sceneRelations = /\b(?:of|with|featuring|showing|through|behind|outside|inside|beside|next to|near|on|at|in|under|beneath|above|against|across|framed by|surrounded by|reflect(?:ed|ions?)?|glowing through|sitting|standing|parked|placed|resting|floating|riding)\b/i;
const lightAndAtmosphere = /\b(?:light(?:ing)?|glow(?:ing)?|amber|golden|warm|soft|natural|sunrise|sunset|dusk|dawn|mist|fog|rain|rain[- ]streaked|wet|shadows?|reflection|reflections|neon|backlit|overcast|moody|dramatic|hazy|steam(?:ing)?|smoke|sunlight)\b/i;
const compositionAndCamera = /\b(?:composition|shallow depth of field|depth of field|bokeh|wide[- ]angle|close[- ]up|macro|sharp focus|soft focus|foreground|background|perspective|camera|lens|angle|framing|rule of thirds|focus|reflection|reflections|film grain|grain|high dynamic range|hdr|long exposure)\b/i;
const visualStyleAndMedium = /\b(?:photo(?:graphic)?|photograph|photographic capture|cinematic|hyper[- ]?realistic|photorealistic|realistic|3d render|render|illustration|painting|sketch|film|editorial|product shot|product photograph|watercolor|watercolour|oil painting|digital art|artistic|aesthetic|premium|beautiful|futuristic|matte[- ](?:black|white))\b/i;
const directVisualMedium = /\b(?:photo(?:graphic)?|photograph|photographic capture|3d render|render|illustration|painting|sketch|product shot|product photograph|digital art)\b/i;
const visualConstraints = /\b(?:no text|without text|no logo|no logos|no watermark|no watermarks|aspect ratio|resolution|dimensions|color palette|colour palette|color grading|colour grading|high detail|detailed|authentic)\b/i;
const explanatoryOrQuestion = /\?|^(?:what|why|how|when|where|who|explain|tell me|describe|discuss|compare|improve this prompt)\b/i;

function countMatches(text, expression) {
  return (text.match(expression) || []).length;
}

function hasImplicitVisualBrief(prompt) {
  if (explanatoryOrQuestion.test(prompt) || textTaskLead.test(prompt)) return false;
  const wordCount = prompt.match(/[\p{L}\p{N}]+/gu)?.length || 0;
  if (wordCount < 6) return false;

  const subjectCount = countMatches(prompt, visualSubjects);
  if (!subjectCount) return false;

  const evidence = [
    sceneRelations.test(prompt),
    lightAndAtmosphere.test(prompt),
    compositionAndCamera.test(prompt),
    visualStyleAndMedium.test(prompt),
    visualConstraints.test(prompt),
  ].filter(Boolean).length;

  // A scene plus two independent visual-detail groups is a strong generation
  // brief. Shorter scene descriptions can qualify when they name several visual
  // subjects and contain explicit visual treatment (e.g. a beautiful landscape).
  return (sceneRelations.test(prompt) && evidence >= 3) ||
    (subjectCount >= 3 && evidence >= 2) ||
    (subjectCount >= 2 && evidence >= 3) ||
    (subjectCount >= 1 && sceneRelations.test(prompt) && directVisualMedium.test(prompt));
}

/**
 * Classifies the user's intent before normal chat orchestration.
 * IMAGE_ANALYSIS continues through the normal provider path with the attached
 * image context; IMAGE_GENERATION and IMAGE_EDIT use the image service.
 */
export function classifyImageIntent(text, {
  hasUploadedImage = false,
  hasConversationImage = false,
} = {}) {
  const prompt = String(text || "").trim();
  if (!prompt) return "TEXT";

  const hasImageSource = hasUploadedImage || hasConversationImage;
  const refersToExisting = imageReference.test(prompt);

  const asksToAnalyze = /\b(?:what(?:'s| is)? shown|what(?:'s| is) in|identify|analy[sz]e|inspect|describe|read|summari[sz]e)\b/i.test(prompt) &&
    (hasImageSource || refersToExisting || /\b(?:image|picture|photo|photograph|screenshot)\b/i.test(prompt));
  if (asksToAnalyze && !editAction.test(prompt)) return "IMAGE_ANALYSIS";

  if (textTaskLead.test(prompt) || explanatoryLead.test(prompt)) return "TEXT";

  // Editing is source-dependent and must win over broad visual-description
  // signals, especially when the user says "make this photo look...".
  const asksToEdit = (editAction.test(prompt) &&
    (refersToExisting || imageEditSubject.test(prompt) || hasImageSource)) ||
    addToImage.test(prompt) ||
    (refersToExisting && /\b(?:make|convert|apply|adjust)\b/i.test(prompt));
  if (asksToEdit) return "IMAGE_EDIT";

  // An explicit new-image action wins over the mere presence of an older image
  // in the conversation; this prevents a new visual prompt from becoming an edit.
  if (explicitGeneration.test(prompt) || visualOutputIntent.test(prompt) || explicitMakeImage.test(prompt)) return "IMAGE_GENERATION";

  if (hasImplicitVisualBrief(prompt)) return "IMAGE_GENERATION";

  return "TEXT";
}

// Compatibility adapter used by the current composer. Keeping operation names
// stable avoids changing the existing image generation/edit execution paths.
export function classifyImageOperation(text, context = {}) {
  const intent = classifyImageIntent(text, context);
  if (intent === "IMAGE_GENERATION") return "generate";
  if (intent === "IMAGE_EDIT") {
    return context.hasUploadedImage || context.hasConversationImage ? "edit" : "edit_missing_source";
  }
  return "text";
}

export function isImageFile(file) {
  return Boolean(file?.type?.startsWith("image/"));
}
