import unittest
from src.tools import extract_upi_vpa, extract_bank_details, extract_links

class TestTools(unittest.TestCase):
    def test_extract_upi(self):
        text = "Please pay to scammer@okicici and not to user@bank"
        upis = extract_upi_vpa(text)
        self.assertIn("scammer@okicici", upis)
        self.assertIn("user@bank", upis)

    def test_extract_bank_details_pairs(self):
        text = "Account: 123456789 IFSC: SBIN0001234"
        details = extract_bank_details(text)
        self.assertEqual(len(details), 1)
        self.assertEqual(details[0]['acc_no'], "123456789")
        self.assertEqual(details[0]['ifsc'], "SBIN0001234")

    def test_extract_bank_details_unpaired(self):
        text = "Account 123456789 and another 987654321"
        details = extract_bank_details(text)
        self.assertEqual(len(details), 2)
        # Check that both are found
        accs = [d['acc_no'] for d in details]
        self.assertIn("123456789", accs)
        self.assertIn("987654321", accs)

    def test_extract_links(self):
        text = "Click here http://scam.com or https://secure.com"
        links = extract_links(text)
        self.assertIn("http://scam.com", links)
        self.assertIn("https://secure.com", links)

if __name__ == "__main__":
    unittest.main()
