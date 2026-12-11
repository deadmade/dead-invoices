//! Renders a computed invoice with the Typst template to PDF bytes and SVG pages.

use crate::invoice::ComputedInvoice;
use typst::foundations::{Bytes, Dict, IntoValue};
use typst_as_lib::{TypstEngine, TypstTemplateMainFile};
use typst_layout::PagedDocument;

static TEMPLATE: &str = include_str!("../templates/invoice.typ");
static REGULAR: &[u8] = include_bytes!("../fonts/LiberationSans-Regular.ttf");
static BOLD: &[u8] = include_bytes!("../fonts/LiberationSans-Bold.ttf");

/// The template and fonts, loaded once; no packages and no system fonts.
pub struct Renderer {
    engine: TypstEngine<TypstTemplateMainFile>,
}

impl Renderer {
    #[expect(
        clippy::new_without_default,
        reason = "the interface is `Renderer::new` only"
    )]
    pub fn new() -> Renderer {
        let engine = TypstEngine::builder()
            .main_file(TEMPLATE)
            .fonts([REGULAR, BOLD])
            .build();
        Renderer { engine }
    }

    /// The invoice as PDF bytes, for Print.
    pub fn pdf(&self, invoice: &ComputedInvoice, logo: Option<&[u8]>) -> Result<Vec<u8>, String> {
        let doc = self.compile(invoice, logo)?;
        typst_pdf::pdf(&doc, &Default::default()).map_err(|diags| {
            diags
                .iter()
                .map(|d| d.message.as_str())
                .collect::<Vec<_>>()
                .join("\n")
        })
    }

    /// One SVG string per page, for the preview.
    pub fn svg_pages(
        &self,
        invoice: &ComputedInvoice,
        logo: Option<&[u8]>,
    ) -> Result<Vec<String>, String> {
        let doc = self.compile(invoice, logo)?;
        Ok(doc
            .pages()
            .iter()
            .map(|page| typst_svg::svg(page, &Default::default()))
            .collect())
    }

    fn compile(
        &self,
        invoice: &ComputedInvoice,
        logo: Option<&[u8]>,
    ) -> Result<PagedDocument, String> {
        let data = serde_json::to_string(invoice).map_err(|e| e.to_string())?;
        let mut inputs = Dict::new();
        inputs.insert("data".into(), data.into_value());
        inputs.insert(
            "logo".into(),
            logo.map(|b| Bytes::new(b.to_vec())).into_value(),
        );
        self.engine
            .compile_with_input(inputs)
            .output
            .map_err(|e| e.to_string())
    }
}
