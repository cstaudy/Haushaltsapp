// Local-only PDF text extraction. No upload, OCR or automatic booking.
export async function extractPdfText(bytes, pdfjsOverride){
 if(!(bytes instanceof Uint8Array)||bytes.length<5||bytes.length>8*1024*1024)throw Error('PDF-Dateigröße ungültig');
 if(String.fromCharCode(...bytes.subarray(0,5))!=='%PDF-')throw Error('Kein gültiger PDF-Dateikopf');
 let pdfjs=pdfjsOverride;
 if(!pdfjs){try{pdfjs=await import('./vendor/pdf.mjs')}catch{throw Error('PDF-Lesemodul noch nicht bereitgestellt');}}
 if(!pdfjsOverride)pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.mjs',import.meta.url).href;
 const task=pdfjs.getDocument({data:bytes.slice(),useSystemFonts:true,isEvalSupported:false});
 let doc;
 try{
  doc=await task.promise;
  if(!Number.isInteger(doc.numPages)||doc.numPages<1||doc.numPages>60)throw Error('PDF hat zu viele Seiten (maximal 60)');
  const lines=[];
  for(let pageNumber=1;pageNumber<=doc.numPages;pageNumber++){
   const page=await doc.getPage(pageNumber);
   const content=await page.getTextContent();
   let current='',previousY=null;
   for(const item of content.items){
    if(typeof item.str!=='string')continue;
    const y=Array.isArray(item.transform)?item.transform[5]:null;
    if(previousY!==null&&y!==null&&Math.abs(y-previousY)>3){lines.push(current);current='';}
    current+=(current?' ':'')+item.str;
    if(item.hasEOL){lines.push(current);current='';}
    previousY=y;
   }
   if(current)lines.push(current);
   page.cleanup();
  }
  const text=lines.join('\n');
  if(text.length>300000)throw Error('PDF enthält zu viel Text');
  return {pages:doc.numPages,text};
 }finally{if(doc)await doc.destroy();else await task.destroy();}
}
