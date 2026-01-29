"""
Test script for malware parser
"""

import os
import json
from pathlib import Path
from malware_parser import AdvancedMalwareReportParser, ParsedReportData

def test_parser():
    """Test parser without Azure Storage"""
    
    # Create test report
    test_report = """
    Annabelle Malware Analysis Report
    
    Executive Summary:
    Annabelle is a sophisticated ransomware first discovered on February 1, 2018.
    It uses AES-256 encryption and targets Windows systems.
    
    Technical Details:
    
    SHA256: 716335BA5CD1E7186C40295B199190E2B6655E48F1C1CBE12139BA67FAA5E1AC
    MD5: abc123def456ghi789jkl012mno345pq
    
    Network Activity:
    C2 IP: 13.89.179.12
    Domain: malicious-site.com
    
    Behavior:
    The malware disables Windows Defender via registry modification at:
    HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows Defender
    
    It executes: vssadmin delete shadows /all /quiet
    
    MITRE ATT&CK Mapping:
    - T1486: Data Encrypted for Impact
    - T1490: Inhibit System Recovery
    - T1562.001: Disable or Modify Tools
    
    First seen: 2018-02-01
    Last seen: 2025-09-22
    """
    
    # Save to temporary file
    test_file = "test_report.txt"
    with open(test_file, 'w') as f:
        f.write(test_report)
    
    # Convert to DOCX for proper testing
    try:
        import docx
        doc = docx.Document()
        for para in test_report.split('\n'):
            doc.add_paragraph(para)
        test_docx = "test_report.docx"
        doc.save(test_docx)
        test_file = test_docx
    except Exception as e:
        print(f"Warning: Could not create DOCX, using text file: {e}")
    
    # Initialize parser
    parser = AdvancedMalwareReportParser()
    
    print("="*60)
    print("MALWARE PARSER TEST")
    print("="*60)
    
    # Test text extraction
    print("\n[1] Testing text extraction...")
    try:
        text = parser.extract_text(test_file)
        print(f"✓ Extracted {len(text)} characters")
    except Exception as e:
        print(f"✗ Text extraction failed: {e}")
        return
    
    # Test malware name extraction
    print("\n[2] Testing malware name extraction...")
    name, aliases = parser.extract_malware_name(text)
    print(f"✓ Name: {name}")
    print(f"✓ Aliases: {aliases}")
    
    # Test category detection
    print("\n[3] Testing category detection...")
    category = parser.detect_category(text)
    print(f"✓ Category: {category}")
    
    # Test platform detection
    print("\n[4] Testing platform detection...")
    platforms = parser.detect_platforms(text)
    print(f"✓ Platforms: {platforms}")
    
    # Test capability detection
    print("\n[5] Testing capability detection...")
    capabilities = parser.detect_capabilities(text)
    print(f"✓ Capabilities ({len(capabilities)}):")
    for cap in capabilities:
        print(f"  - {cap}")
    
    # Test IOC extraction
    print("\n[6] Testing IOC extraction...")
    iocs = parser.extract_iocs(text)
    print(f"✓ Extracted {len(iocs)} IOCs:")
    
    ioc_types = {}
    for ioc in iocs:
        if ioc.type not in ioc_types:
            ioc_types[ioc.type] = []
        ioc_types[ioc.type].append(ioc.value)
    
    for ioc_type, values in ioc_types.items():
        print(f"  - {ioc_type}: {len(values)} found")
        for value in values[:2]:  # Show first 2
            print(f"    * {value}")
    
    # Test MITRE technique extraction
    print("\n[7] Testing MITRE technique extraction...")
    techniques = parser.extract_mitre_techniques(text)
    print(f"✓ Identified {len(techniques)} techniques:")
    for tech in techniques:
        print(f"  - {tech.technique_id}: {tech.technique_name} ({tech.tactic})")
    
    # Test date extraction
    print("\n[8] Testing date extraction...")
    first_seen, last_seen = parser.extract_dates(text)
    print(f"✓ First seen: {first_seen}")
    print(f"✓ Last seen: {last_seen}")
    
    # Test threat scoring
    print("\n[9] Testing threat scoring...")
    threat_score = parser.calculate_threat_score(text, capabilities)
    print(f"✓ Threat Score: {threat_score}/100")
    
    # Full parse test
    print("\n[10] Running full parse...")
    try:
        parsed_data = parser.parse_report(test_file)
        print("✓ Full parse successful!")
        
        # Save to JSON
        output = {
            'family_name': parsed_data.family_name,
            'category': parsed_data.category,
            'threat_score': parsed_data.threat_score,
            'ioc_count': len(parsed_data.iocs),
            'technique_count': len(parsed_data.mitre_techniques),
            'capability_count': len(parsed_data.capabilities)
        }
        
        with open('test_output.json', 'w') as f:
            json.dump(output, f, indent=2)
        
        print("\n✓ Results saved to test_output.json")
        
    except Exception as e:
        print(f"✗ Full parse failed: {e}")
        import traceback
        traceback.print_exc()
    
    # Cleanup
    try:
        os.remove(test_file)
        if Path("test_report.txt").exists():
            os.remove("test_report.txt")
    except:
        pass
    
    print("\n" + "="*60)
    print("TEST COMPLETE")
    print("="*60)

if __name__ == "__main__":
    test_parser()