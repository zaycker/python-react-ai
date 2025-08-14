from typing import Dict, Any, Optional
import re
from datetime import datetime


class MetadataExtractor:
    """Mock metadata extraction service for legal documents"""

    def __init__(self):
        self.document_type_keywords = {
            "contract": ["agreement", "contract", "hereby agree", "party", "consideration"],
            "policy": ["policy", "procedure", "guidelines", "rules", "compliance"],
            "legal_notice": ["notice", "notification", "hereby notify", "legal notice"],
            "terms_of_service": ["terms", "service", "user agreement", "terms of use"],
            "privacy_policy": ["privacy", "personal information", "data collection"],
            "lease": ["lease", "tenant", "landlord", "rent", "premises"],
            "employment": ["employment", "employee", "employer", "job", "position"],
            "invoice": ["invoice", "billing", "payment", "due date", "total amount"],
            "legal_brief": ["brief", "court", "plaintiff", "defendant", "whereas"]
        }

        self.jurisdiction_patterns = [
            r"state of (\w+)",
            r"jurisdiction of (\w+)",
            r"governed by.*laws of (\w+)",
            r"(\w+) state law",
            r"court of (\w+)"
        ]

    def extract_metadata(self, text: str, filename: str = "") -> Dict[str, Any]:
        """Extract metadata from document text"""
        if not text or not text.strip():
            return self._empty_metadata()

        metadata = {
            "title": self._extract_title(text, filename),
            "author": self._extract_author(text),
            "subject": self._extract_subject(text),
            "keywords": self._extract_keywords(text),
            "document_type": self._classify_document_type(text),
            "jurisdiction": self._extract_jurisdiction(text),
            "language": self._detect_language(text),
            "confidence_score": self._calculate_confidence_score(text),
            "extracted_entities": self._extract_entities(text)
        }

        return metadata

    def _empty_metadata(self) -> Dict[str, Any]:
        """Return empty metadata structure"""
        return {
            "title": None,
            "author": None,
            "subject": None,
            "keywords": None,
            "document_type": "unknown",
            "jurisdiction": None,
            "language": "en",
            "confidence_score": 0.0,
            "extracted_entities": {}
        }

    def _extract_title(self, text: str, filename: str) -> Optional[str]:
        """Extract document title"""
        lines = text.split('\n')[:10]  # Check first 10 lines

        # Look for title patterns
        for line in lines:
            line = line.strip()
            if not line or len(line) < 5:
                continue

            # Skip lines that are all caps and very short
            if line.isupper() and len(line) < 15:
                continue

            # Skip lines with common headers
            if any(word in line.lower() for word in ['page', 'confidential', 'draft']):
                continue

            # If it looks like a title (not too long, has some caps)
            if 10 <= len(line) <= 100 and any(c.isupper() for c in line):
                return line

        # Fallback to filename without extension
        if filename:
            return filename.rsplit('.', 1)[0].replace('_', ' ').replace('-', ' ').title()

        return None

    def _extract_author(self, text: str) -> Optional[str]:
        """Extract document author"""
        # Look for author patterns
        author_patterns = [
            r"author:?\s*([^\n]+)",
            r"by:?\s*([^\n]+)",
            r"prepared by:?\s*([^\n]+)",
            r"created by:?\s*([^\n]+)"
        ]

        for pattern in author_patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                return match.group(1).strip()

        return None

    def _extract_subject(self, text: str) -> Optional[str]:
        """Extract document subject/summary"""
        lines = text.split('\n')

        # Look for subject patterns
        for line in lines:
            if any(keyword in line.lower() for keyword in ['subject:', 're:', 'regarding:']):
                return line.split(':', 1)[-1].strip()

        # Return first substantial paragraph as subject
        paragraphs = [p.strip() for p in text.split('\n\n') if p.strip()]
        for para in paragraphs[:3]:
            if 50 <= len(para) <= 300:
                return para[:200] + "..." if len(para) > 200 else para

        return None

    def _extract_keywords(self, text: str) -> Optional[str]:
        """Extract key terms and phrases"""
        legal_terms = [
            "agreement", "contract", "party", "consideration", "terms", "conditions",
            "liability", "damages", "breach", "termination", "jurisdiction", "governing law",
            "indemnification", "confidential", "proprietary", "intellectual property",
            "force majeure", "arbitration", "dispute resolution", "compliance"
        ]

        found_terms = []
        text_lower = text.lower()

        for term in legal_terms:
            if term in text_lower:
                found_terms.append(term)

        return ", ".join(found_terms[:10]) if found_terms else None

    def _classify_document_type(self, text: str) -> str:
        """Classify the type of legal document"""
        text_lower = text.lower()
        scores = {}

        for doc_type, keywords in self.document_type_keywords.items():
            score = sum(text_lower.count(keyword.lower()) for keyword in keywords)
            if score > 0:
                scores[doc_type] = score

        if scores:
            return max(scores.items(), key=lambda x: x[1])[0]

        return "legal_document"

    def _extract_jurisdiction(self, text: str) -> Optional[str]:
        """Extract legal jurisdiction"""
        for pattern in self.jurisdiction_patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                return match.group(1).title()

        return None

    def _detect_language(self, text: str) -> str:
        """Detect document language (simplified)"""
        # Simple heuristic - check for common English legal terms
        english_indicators = ["the", "and", "or", "of", "to", "in", "for", "agreement", "contract"]
        english_score = sum(text.lower().count(word) for word in english_indicators)

        # For now, assume English if we find common English words
        return "en" if english_score > 10 else "unknown"

    def _calculate_confidence_score(self, text: str) -> float:
        """Calculate confidence score for metadata extraction"""
        factors = []

        # Length factor
        length_score = min(len(text) / 5000, 1.0)  # More text = higher confidence
        factors.append(length_score * 0.3)

        # Structure factor - presence of legal formatting
        structure_indicators = ["WHEREAS", "NOW THEREFORE", "IN WITNESS WHEREOF", "Article", "Section"]
        structure_score = min(sum(1 for indicator in structure_indicators if indicator in text) / 3, 1.0)
        factors.append(structure_score * 0.4)

        # Legal terms factor
        legal_terms = ["agreement", "contract", "party", "jurisdiction", "governing law", "liability"]
        legal_score = min(sum(1 for term in legal_terms if term.lower() in text.lower()) / 4, 1.0)
        factors.append(legal_score * 0.3)

        return sum(factors)

    def _extract_entities(self, text: str) -> Dict[str, Any]:
        """Extract named entities and key information"""
        entities = {
            "parties": self._extract_parties(text),
            "dates": self._extract_dates(text),
            "amounts": self._extract_amounts(text),
            "locations": self._extract_locations(text)
        }

        return entities

    def _extract_parties(self, text: str) -> list:
        """Extract party names from legal document"""
        party_patterns = [
            r"party[:\s]+([^\n,]+)",
            r"between\s+([^,\n]+)\s+and\s+([^,\n]+)",
            r"([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s*\(\"[^\"]+\"\)"
        ]

        parties = []
        for pattern in party_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            for match in matches:
                if isinstance(match, tuple):
                    parties.extend([m.strip() for m in match if m.strip()])
                else:
                    parties.append(match.strip())

        return list(set(parties))[:5]  # Limit to 5 parties

    def _extract_dates(self, text: str) -> list:
        """Extract important dates"""
        date_patterns = [
            r"\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b",
            r"\b([A-Za-z]+\s+\d{1,2},?\s+\d{4})\b",
            r"\b(\d{1,2}\s+[A-Za-z]+\s+\d{4})\b"
        ]

        dates = []
        for pattern in date_patterns:
            matches = re.findall(pattern, text)
            dates.extend(matches)

        return list(set(dates))[:10]  # Limit to 10 dates

    def _extract_amounts(self, text: str) -> list:
        """Extract monetary amounts"""
        amount_patterns = [
            r"\$[\d,]+\.?\d*",
            r"USD\s*[\d,]+\.?\d*",
            r"(\d+(?:,\d{3})*(?:\.\d{2})?)\s*dollars?"
        ]

        amounts = []
        for pattern in amount_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            amounts.extend(matches)

        return list(set(amounts))[:5]  # Limit to 5 amounts

    def _extract_locations(self, text: str) -> list:
        """Extract location references"""
        # Simple state/country extraction
        location_patterns = [
            r"\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*),\s*([A-Z]{2})\b",  # City, State
            r"\bState of ([A-Z][a-z]+)\b",
            r"\bin ([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*) State\b"
        ]

        locations = []
        for pattern in location_patterns:
            matches = re.findall(pattern, text)
            for match in matches:
                if isinstance(match, tuple):
                    locations.extend([m.strip() for m in match if m.strip()])
                else:
                    locations.append(match.strip())

        return list(set(locations))[:5]  # Limit to 5 locations


# Global instance
metadata_extractor = MetadataExtractor()
