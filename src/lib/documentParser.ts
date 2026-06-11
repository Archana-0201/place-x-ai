/**
 * documentParser.ts
 * Utility to extract text from TXT, PDF, and DOCX files entirely on the client-side.
 * Loads required library engines via highly reliable CDNs on demand to ensure perfect build bundle speeds.
 */

// Define helper to load scripts dynamically
function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    // Check if script is already injected
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = (err) => reject(new Error(`Failed to load script: ${src}`));
    document.head.appendChild(script);
  });
}

/**
 * Parses a plain text or markdown file
 */
function parseTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      resolve(e.target?.result as string || "");
    };
    reader.onerror = () => reject(new Error("Failed to read text file."));
    reader.readAsText(file);
  });
}

/**
 * Dynamically loads PDF.JS and extracts text content page-by-page
 */
async function parsePdfFile(file: File, onProgress?: (msg: string) => void): Promise<string> {
  onProgress?.("Loading PDF decryption engine...");
  await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js");
  
  const pdfjsLib = (window as any).pdfjsLib;
  if (!pdfjsLib) {
    throw new Error("PDF processing engine failed to initialize.");
  }
  
  // Configure PDF worker
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js";
  
  onProgress?.("Reading document bytes...");
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  
  const pdf = await loadingTask.promise;
  let extractedText = "";
  const numPages = pdf.numPages;
  
  for (let i = 1; i <= numPages; i++) {
    onProgress?.(`Extracting text from page ${i} of ${numPages}...`);
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(" ");
    extractedText += pageText + "\n";
  }
  
  return extractedText.trim();
}

/**
 * Dynamically loads Mammoth.JS and extracts raw text from a DOCX Word format
 */
async function parseDocxFile(file: File, onProgress?: (msg: string) => void): Promise<string> {
  onProgress?.("Loading Word extraction engine...");
  await loadScript("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js");
  
  const mammoth = (window as any).mammoth;
  if (!mammoth) {
    throw new Error("Word processing engine failed to initialize.");
  }
  
  onProgress?.("Unpacking Word document structure...");
  const arrayBuffer = await file.arrayBuffer();
  
  const result = await mammoth.extractRawText({ arrayBuffer });
  if (result.warnings && result.warnings.length > 0) {
    console.warn("Word parser warning:", result.warnings);
  }
  
  return result.value || "";
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const b64 = (reader.result as string).split(",")[1];
      resolve(b64);
    };
    reader.onerror = (error) => reject(error);
  });
}

/**
 * Central routing entry point to parse any supported study file types
 */
export async function parseDocumentFile(
  file: File,
  onProgress?: (msg: string) => void
): Promise<{ title: string; content: string; fileData?: string; mimeType?: string }> {
  const fileName = file.name;
  const extension = fileName.split(".").pop()?.toLowerCase();
  
  // Clean default title by removing extension
  const title = fileName.substring(0, fileName.lastIndexOf(".")) || fileName;
  
  let content = "";
  let fileData: string | undefined = undefined;
  let mimeType: string | undefined = undefined;
  
  if (extension === "txt" || extension === "md" || extension === "csv") {
    content = await parseTextFile(file);
  } else if (extension === "pdf") {
    content = await parsePdfFile(file, onProgress);
    try {
      fileData = await fileToBase64(file);
      mimeType = "application/pdf";
    } catch (err) {
      console.warn("Failed to convert PDF to base64:", err);
    }
  } else if (extension === "docx") {
    content = await parseDocxFile(file, onProgress);
  } else {
    throw new Error(`Unsupported file format (.${extension}). Please upload .pdf, .docx, or plain text (.txt, .md).`);
  }
  
  if (!content.trim() && !fileData) {
    throw new Error("No textual content could be extracted from this document.");
  }
  
  return { title, content, fileData, mimeType };
}
