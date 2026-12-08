// Branch network seeded into the `branches` table on first `npm run db:migrate`.
// Transcribed from the branch list (phone numbers intentionally not included).
// After seeding, edit branches in the admin portal (Branches), not here.
//
// Columns: [region, kind, reportsTo, contactPerson, city, pincode, email, address]
//   reportsTo is internal and left blank in this public file: fill it in the admin portal (Branches).
//   kind: 'head_office' | 'branch' | 'channel'
//
// Corrections made while transcribing (verify in admin):
//   - Bhilai: email domain "parkersconsltings.com" -> "parkersconsultings.com"
//   - Mandsaur (Lokendra Parkhe): pincode 45800 -> 458001
//   - Lucknow (Sanjeev Srivastava): pincode 2260010 -> 226001
//   - Rudrapur (Vishnu Agarwal): pincode 331302 -> 263153 (as in the address)
//   - Kaithal (Sanjeev Kumar): city set to Yamuna Nagar (address and pincode are Yamuna Nagar)
//   - Kolkata: "Vejay K Sahrma" -> "Vijay K Sharma" (matches the email)
// Left blank because the sheet was unreadable or missing:
//   - Patna (Aadarsh Shreevastava): email cut off in the sheet
//   - Motihari: pincode "84543" is incomplete; Dhanbad: pincode 842002 is a Muzaffarpur code
//   - Pune (Aniket Khandale), Kolkata (Suraj Kumar Singh), Ranchi (Santosh Kumar Bharti),
//     Bhubaneswar (Mahendra Kumar Sahoo): no email in the sheet
const PC = '@parkersconsultings.com'
const INDORE = (office) => `Office No: ${office}, Apollo Square, Race Course Road, Janjeerwala Square, Indore - 452003 (M.P.)`
const BHOPAL = 'Plot No 1/7, 1st Floor, Amber Complex, Zone 2, M.P. Nagar, Near Hero Varenyam Showroom, Bhopal 462011'
const UJJAIN = 'Office No. 301, 302, 303, 3rd Floor, Mani Trade Centre, Freeganj, Ujjain (M.P.) 456010'
const LAXMI_NAGAR = 'F-212, Aditya Tower, Plot No-05, Laxmi Nagar District Centre, Near V3S Mall, Delhi 110092'
const RUDRAPUR = 'Awas Vikas First Floor, Opposite Janseva Kendra, Rudrapur, 263153'
const SUMMIT = 'The Summit Business Park, Office No 926, Behind Guru Nanak Petrol Pump, Western Express Highway, Andheri East, Mumbai - 400069'
const VIMAN_NAGAR = 'B Wing, 2nd Floor, Office No 2010 B, Viman Nagar, Near Phoenix Mall, Pune - 411014'
const COMMERCE_HOUSE = 'Commerce House, 2A, Ganesh Chandra Avenue, 9th Floor, Office No. 10A, Kolkata 700013'

export const seedBranches = [
  // ---- Madhya Pradesh ----
  ['Madhya Pradesh', 'head_office', '', '', 'Indore', '452003', '', INDORE('254, 256, 306, 307, 308, 311, 404, 407, 410')],
  ['Madhya Pradesh', 'branch', '', 'Mr. Navdeep Singh Chouhan', 'Indore', '452001', `navdeep.singh${PC}`, INDORE('310')],
  ['Madhya Pradesh', 'branch', '', 'Mr. Sanjay Jha', 'Indore', '452001', `sanjaykumar.jha${PC}`, INDORE('254')],
  ['Madhya Pradesh', 'branch', '', 'Mr. Piyush Soni', 'Indore', '452001', `piyush.soni1${PC}`, INDORE('410')],
  ['Madhya Pradesh', 'branch', '', 'Mr. Shailendra Lodhi', 'Indore', '452001', `shailendra.lodhi${PC}`, INDORE('410')],
  ['Madhya Pradesh', 'branch', '', 'Mr. Piyush Agarwal', 'Indore', '452001', `piyush.agrawal${PC}`, INDORE('410')],
  ['Madhya Pradesh', 'branch', '', 'Mr. Sapan Ghugre', 'Indore', '452001', `sapan.ghugre${PC}`, INDORE('310')],
  ['Madhya Pradesh', 'branch', '', 'Mr. Ashish Chandorkar', 'Indore', '452001', `ashish.chandorkar${PC}`, INDORE('254')],
  ['Madhya Pradesh', 'branch', '', 'Mr. Ritesh Gupta', 'Indore', '452001', `ritesh.gupta${PC}`, INDORE('410')],
  ['Madhya Pradesh', 'branch', '', 'Miss Rupali Chandelkar', 'Bhopal', '462011', `bhopal${PC}`, BHOPAL],
  ['Madhya Pradesh', 'branch', '', 'Mr. Nadeem Ansari', 'Bhopal', '462011', `nadeem.ansari${PC}`, BHOPAL],
  ['Madhya Pradesh', 'channel', '', 'Mr. Subhash Chouksey', 'Bhopal', '462011', 'dakshbpl1@gmail.com', 'S-7, Plot No. 162, M.P. Nagar, Bhopal, Madhya Pradesh - 462011'],
  ['Madhya Pradesh', 'branch', '', 'Mr. Vinay Mehta', 'Bhopal', '462011', `vinay.mehta${PC}`, '1/7 Amber Complex, Zone 2, M.P. Nagar, Bhopal'],
  ['Madhya Pradesh', 'channel', '', 'Mr. Jitendra Gupta', 'Jabalpur', '482001', `jitendra.gupta${PC}`, 'T-1, Third Floor, Jain Tower, Russel Chowk, In front of Samdariya Inn Hotel, Jabalpur'],
  ['Madhya Pradesh', 'channel', '', 'Mr. Deepak Rathore', 'Gwalior', '474006', 'deepak.d3@gmail.com', 'Second Floor, Vinayak Tower, Union Bank of India, Sirol Chouraha, Near DB City, Gwalior'],
  ['Madhya Pradesh', 'branch', '', 'Mr. Ashish Jain', 'Gwalior', '474009', `ashish.jain${PC}`, 'S-18, 2nd Floor, Parasmani Mall, Jayendraganj, Gwalior'],
  ['Madhya Pradesh', 'channel', '', 'Mr. Lokendra Parkhe', 'Mandsaur', '458001', 'lokendra.parakh12@gmail.com', 'PR Financial Services, 6 Mishra Bhawan, Gandhi Chouraha, Mandsaur'],
  ['Madhya Pradesh', 'channel', '', 'Mr. Mayank Nahar', 'Mandsaur', '458001', 'mayanknahar.1992@gmail.com', 'Gruhasti Financial Services, Gol Chouraha, Mandsaur (M.P.)'],
  ['Madhya Pradesh', 'branch', '', 'Mr. Arjun Jogchand', 'Ujjain', '456010', `arjun.jogchand${PC}`, UJJAIN],
  ['Madhya Pradesh', 'branch', '', 'Mr. Ramnivas Patidar', 'Ujjain', '456010', `ramnivas.patidar${PC}`, UJJAIN],

  // ---- Chhattisgarh ----
  ['Chhattisgarh', 'channel', '', 'Mr. Sandeep Painkara', 'Raipur', '492001', `sandeep.painkra${PC}`, '307, 3rd Floor, Lalganga Shopping Mall, GE Road, Raipur'],
  ['Chhattisgarh', 'channel', '', 'Mr. Deepak Choubey', 'Raipur', '492001', `deepak.choubey${PC}`, 'Chawla Tower, 2nd Floor, Geetanjali Colony, Shankar Nagar, Raipur (C.G.)'],
  ['Chhattisgarh', 'branch', '', 'Mr. Shafique Gazi', 'Raipur', '492001', `mohammed.shafique${PC}`, '4th Floor, Shop No. 412, Studio Complex, Near Pani Tanki, Shankar Nagar, Raipur 492004'],
  ['Chhattisgarh', 'branch', '', 'Mr. Vikram Thapa', 'Raipur', '492004', 'vikram.thapa@yahoo.com', '2nd Floor, Kediya Chamber, Near Lotus Hospital, Ravi Nagar, Pandri, Raipur'],
  ['Chhattisgarh', 'branch', '', 'Mr. Sopan Raj', 'Raipur', '492001', `sopan.raj${PC}`, '213 National Corporate Park, GE Road, Raipur, Chhattisgarh'],
  ['Chhattisgarh', 'channel', '', 'Mr. Sanjeev Sahu', 'Bhilai', '490023', `sanjeev.sahu${PC}`, 'Shop No 145, Ground Floor, Chouhan Estate, Supela, Bhilai, Chhattisgarh 490023'],

  // ---- Delhi NCR ----
  ['Delhi NCR', 'branch', '', 'Mr. Anurag Nigam', 'Delhi', '201010', `anurag.nigam${PC}`, 'B-338, 3rd Floor, Pacific Business Park, Sahibabad, Ghaziabad, Uttar Pradesh, 201010'],
  ['Delhi NCR', 'branch', '', 'Mr. Virendra Singh', 'Delhi', '110092', `virender.singgh${PC}`, LAXMI_NAGAR],
  ['Delhi NCR', 'branch', '', 'Mr. Pushkar Mehra', 'Delhi', '110092', `pushkarsingh.mehra${PC}`, LAXMI_NAGAR],
  ['Delhi NCR', 'branch', '', 'Mr. Geetam Sobti & Ms. Pooja Virmani', 'Delhi', '110008', `geetam.sobti${PC}, pooja.virmani${PC}`, 'Office No 606, 6th Floor, Rattan Jyoti Tower, Rajendra Place, New Delhi 110008'],
  ['Delhi NCR', 'branch', '', 'Mr. Sachin Kumar', 'Noida', '201301', `sachin.kumar${PC}`, 'B-14, S-01, 2nd Floor, Sector 1, Noida, 201301'],
  ['Delhi NCR', 'branch', '', 'Mr. Randheer Pal', 'Noida', '201301', `randheer.pal${PC}`, 'Office No. 1032, 10th Floor, Tower A, Ithum Business Park, Sector 62, Noida, Uttar Pradesh - 201301'],
  ['Delhi NCR', 'branch', '', 'Mr. Sharad Gangwar', 'Noida', '201301', `sharad.gangwar${PC}`, 'B-32, B Block, Sector 2, Noida, Uttar Pradesh - 201301'],
  ['Delhi NCR', 'branch', '', 'Mr. Ibrar Ali', 'Ghaziabad', '201010', `ibrar.ali${PC}`, 'AAF 03, Upper Ground Floor, Azura Shipra Krishna, Kaushambi, Ghaziabad'],
  ['Delhi NCR', 'branch', '', 'Ms. Pallavi Roy', 'Ghaziabad', '201005', `dheeraj.roy${PC}`, 'Plot No-190, Basement-2, Shalimar Garden Extension-1, Near Dayanand Park, Ghaziabad'],
  ['Delhi NCR', 'branch', '', 'Mr. Karm Singh', 'Saharanpur', '247001', 'karm.singh4@gmail.com', 'Manakmau, Amar Saheed Inter College, Near Bus Stand, Saharanpur (Uttar Pradesh) 247001'],
  ['Delhi NCR', 'branch', '', 'Mr. Manish Agarwal', 'Ghaziabad', '201014', `manish.agarwal${PC}`, 'IG 37, Arora Shoppers Park, Shakti Khand 2, Indirapuram, Ghaziabad, 201014'],

  // ---- Punjab / Chandigarh / Haryana ----
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Mr. Jay Narayan', 'Gurgaon', '122001', `jay.narayan${PC}`, 'NM 27, Ground Floor, Old DLF Colony, Near Ganpati Honda, Sector 14, Gurgaon 122001'],
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Mr. Ravi Kumar', 'Rohtak', '124001', `ravi.kumar${PC}`, 'SCF 30, 1st Floor, Appu Ghar Complex, Rohtak, Haryana 124001'],
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Mr. Amit Kumar', 'Rohtak', '124001', 'amitsingh8400@gmail.com', 'SCF 30, 1st Floor, Appu Ghar Complex, Rohtak, Haryana 124001'],
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Mr. Virendra Singh', 'Chandigarh', '160026', `virender.singgh${PC}`, 'Office No. 105, First Floor, SCO 9, Sector 26, Chandigarh 160019'],
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Mr. Pankaj Kashyap', 'Jalandhar', '144001', `pankajkumar${PC}`, 'SCO 3, 3rd Floor, PUDA Complex, Ladhowali Road, Jalandhar 144001'],
  ['Punjab / Chandigarh / Haryana', 'channel', '', 'Mr. Saji Thomas', 'Mohali', '160055', `saji.thomas${PC}`, 'Cabin No. 18, SCF No. 15-16-17, Market Benipal Basement, Mohali Nagar, S.A.S. Phase-10, Punjab 160062'],
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Mr. Jitendra Sharma', 'Shimla, HP', '171012', 'jitendrasharma1144@gmail.com', 'Office No. 1, Varma Building, Lambidhar, Opposite Varma Trading Co., Dhalli'],
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Mr. Subhash Chander', 'Kaithal', '136027', `subhash.chander${PC}`, 'Secretariat Road, Back Side Maan Hospital, Kaithal (Haryana) 136027'],
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Mr. Ravinder Kumar', 'Kaithal', '136027', `ravinder.kumar${PC}`, 'MITC Colony, Opp. Court Gate No. 2, Near Balaji Hospital, Kaithal, 136027'],
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Mr. Sachin Harjai', 'Yamuna Nagar', '135001', 'omfinancialservices08@gmail.com', 'Shop No 24, 1st Floor, Thapar Colony, Yamuna Nagar, Opp. Sukh Sagar Palace'],
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Mr. Sanjeev Kumar', 'Yamuna Nagar', '135001', `sanjeev.kumar${PC}`, 'Green House PG, Govindpuri Road, Near Sargodha Sweets, Opp. Hari Jewellers, Yamuna Nagar - 135001'],
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Mr. Parmesh Kumar', 'Ludhiana', '141001', `parmesh.kumar${PC}`, '138, 1st Floor, Feroz Gandhi Market, Ludhiana - 141001'],
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Mr. Gaurav Kumar Rahi', 'Faridabad', '121004', `gourav.rahi${PC}`, 'BH-512 A, Puri Business Hub, Sector 81, Faridabad, Haryana'],
  ['Punjab / Chandigarh / Haryana', 'branch', '', 'Miss Salma Khan', 'Dist. Solan', '173220', 'salmakhan011983@gmail.com', 'LIG 23-24, Shop No. 2, Sector 1, Parwanoo'],

  // ---- Uttarakhand ----
  ['Uttarakhand', 'branch', '', 'Mr. Vikas Prajapati', 'Rudrapur', '263153', `vikas.prajapati${PC}`, 'Shop No. 3, JK Tower, Civil Line, U.S. Nagar'],
  ['Uttarakhand', 'branch', '', 'Mr. Vishnu Agarwal', 'Rudrapur', '263153', `vishnu.agarwal${PC}`, RUDRAPUR],
  ['Uttarakhand', 'branch', '', 'Mr. Pankaj Kumar', 'Rudrapur', '263153', `pankaj.singh${PC}`, RUDRAPUR],
  ['Uttarakhand', 'branch', '', 'Mr. Rajnish Kumar Sharma', 'Dehradun', '248001', `rajnish.sharma${PC}`, '1st Floor, Majestic Business Center, Behind Universal Petrol Pump, Ghantaghar'],
  ['Uttarakhand', 'branch', '', 'Mr. Muneesh Kumar', 'Haridwar', '249408', 'manisharidwar@gmail.com', 'Shop No. 101, Maruti Vatika, Jagjeetpur, Laksar Road, Kankhal'],

  // ---- Uttar Pradesh ----
  ['Uttar Pradesh', 'branch', '', 'Mr. Tariq Parvez', 'Kanpur', '208001', `tariq.parvez${PC}`, '85, Cantt, Near Treat Restro Garden, Kanpur'],
  ['Uttar Pradesh', 'channel', '', 'Mr. Anil Verma', 'Kanpur', '208001', 'anverma003@gmail.com', 'Office No. 677 & 678, Padam Tower, 4th Floor, Civil Lines (Near Green Park Chauraha)'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Bharat Khemani', 'Kanpur', '208002', 'khemani276@gmail.com', '7/136 High Rise, TF 32, Swaroop Nagar, Kanpur 208002'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Sanjeev Srivastava', 'Lucknow', '226001', `sanjeev.srivastava${PC}`, 'G-5A, Ground Floor, Aakriti Tower, 19 B Vidhan Sabha Marg, Lucknow'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Amil Siddqui', 'Lucknow', '226005', 'parkers.amil007@gmail.com', '551/166 JHH, Near Reeti Rivaj, Ram Nagar, Alambagh, Lucknow 226005'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Ashish Tiwari', 'Lucknow', '226010', 'shaktiprimefincons@gmail.com', 'D-178, Vibhuti Khand, Gomti Nagar, Lucknow, Behind R K Timber'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Abhijit Singh', 'Lucknow', '226013', `abhijit.singh${PC}`, 'Office No 227, Shalimaar Garden, IIM Road, Lucknow'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Suresh Shrivastava', 'Lucknow', '226001', 'suresh.srivastava.sam@gmail.com', 'G-5, Shagun Palace, Hazratganj'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Deepak Srivastava', 'Raibareli', '226001', 'associates.ds@yahoo.com', '123, Feroz Gandhi Colony'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Pankaj Nigam', 'Allahabad', '211001', 'pankajnigam39@gmail.com', '6, Clive Road, Civil Lines, Near Girls High School (GHS Chauraha)'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Rajiv Malik', 'Dist. Shamli', '247775', 'rajivmalik218@gmail.com', 'Jaat Colony, Kandhala'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Aditya Sharma', 'Saharanpur', '247001', `aditya.sharma${PC}`, '85, Shop No. 3, Maharaja Complex, Below Hotel Garden Grill, Delhi Road'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Shashank Chauhan', 'Saharanpur', '247001', `shashank.chauhan${PC}`, 'Ashok Vatika, Telephone Exchange Road, Near Vani Dairy, Saharanpur, Uttar Pradesh 247001'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Vikas Verma', 'Meerut', '250001', 'verma1983.vv@gmail.com', 'Shop No. 243, 2nd Floor, Ganga Plaza, Begum Bridge Road, Meerut'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Gaurav', 'Meerut', '250002', 'neoovinitasarees@gmail.com', 'Shop No. 22, Kailash Puri, Near Kumar Ashram, Garh Road, Meerut, Uttar Pradesh 250002'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Abhinav Tyagi', 'Meerut', '250004', `abhinav.tyagi${PC}`, 'Ithum Building, Tower A, 10th Floor, Office No. 1032, Near Electronic City Metro Station, Sector 62, Noida'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Rajeev Sharma', 'Gorakhpur', '273001', `rajeev.sharma${PC}`, 'Shop No. 6, Medical Road, Opp. Radhika Complex, Near HDFC Bank, Gorakhpur'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Santosh Kumar', 'Gorakhpur', '273001', `santoshkumar${PC}`, 'Rapti Nagar Phase 4, Near Khajanchi Chowk, Gorakhpur, Uttar Pradesh'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Rajendra Yadav', 'Gorakhpur', '273014', `rajendra.yadav${PC}`, 'VKS Villa, B 113, Ground Floor, Padari Bazaar Road, Shahpur, Gorakhpur, Uttar Pradesh 273014'],
  ['Uttar Pradesh', 'branch', '', 'Mr. Ajay Kumar', 'Gorakhpur', '273008', `ajay.kumar${PC}`, 'Singhriya, Kuraghat, Gas Godam Gali Road, Opposite Utkarsh Bank, Gorakhpur (U.P.)'],
  ['Uttar Pradesh', 'channel', '', 'Mr. Gaurav Pathak', 'Agra', '282002', `gaurav.pathak${PC}`, 'Shop No 3, 2nd Floor, Prateek Centre, Sanjay Place, Agra 282002'],

  // ---- Gujarat ----
  ['Gujarat', 'branch', '', 'Mr. Sahdev Bhawsar', 'Ahmedabad', '380009', `sahdev.bhavsar${PC}`, '402, Jeet Complex, Above Vallabha Dining Hall, Opp. Municipal Market, Near Girish Cold Drink, C G Road'],
  ['Gujarat', 'branch', '', 'Mr. Mayank Mehta', 'Ahmedabad', '380006', `mayank.maheta${PC}`, '401, Atlanta Tower, Off CG Road, Nr Gulbai Tekra, Ahmedabad - 380006'],
  ['Gujarat', 'branch', '', 'Mr. Ashish Sharma', 'Ahmedabad', '380006', `ashish.sharma${PC}`, '805, 8th Floor, Sun Avenue One, Nr. Sun Prima, Shyamal Road, Ambawadi, Ahmedabad - 380006'],
  ['Gujarat', 'channel', '', 'Mr. Chandrakant Patil', 'Surat', '394210', 'scfinance66@gmail.com', 'S-11, 2nd Floor, Silicon Shopper, Above Axis Bank, Udhana'],
  ['Gujarat', 'channel', '', 'Mr. Karnik Doshi', 'Surat', '395003', 'petronas.surat@gmail.com', 'Office No 3, Kashi Corner, Behind Kashi Plaza, Majura Gate, Surat - 395003'],
  ['Gujarat', 'channel', '', 'Mr. Vipul Thakkar', 'Surat', '395009', 'vctfinserv@gmail.com', 'B-205, Tirupati Plaza, Near Collector Office, Athwagate'],
  ['Gujarat', 'branch', '', 'Mr. Paurav Sheth', 'Vadodara', '390007', `paurav.sheth${PC}`, '318, Siddharth Complex, Near Express Hotel, R.C. Dutt Road, Alkapuri'],
  ['Gujarat', 'channel', '', 'Mr. Prem Lachhvani', 'Vadodara', '390007', `prem.lachhavani${PC}`, 'D-130 Indralok Complex, Beside BJP Office, Kanjari Road, Halol - 389350'],

  // ---- Maharashtra ----
  ['Maharashtra', 'branch', '', 'Mr. Manoj Mishra', 'Mumbai', '400069', `manoj.mishra${PC}`, SUMMIT],
  ['Maharashtra', 'branch', '', 'Mr. Manish Pandey', 'Mumbai', '400101', `manish.pandey${PC}`, 'Office No-115, 1st Floor, Gundecha Industrial Estate, Off Western Express Highway, Near Growell’s Mall, Kandivali East'],
  ['Maharashtra', 'branch', '', 'Mr. Ashish Chandorkar', 'Mumbai', '400069', `ashish.chandorkar${PC}`, SUMMIT],
  ['Maharashtra', 'branch', '', 'Mr. Ritesh Taori', 'Pune', '411004', 'ritesh.taori80@gmail.com', 'Office No 26, 1st Floor, Bhosale Shinde Arcade, Near Z Bridge, Deccan, Pune'],
  ['Maharashtra', 'branch', '', 'Mr. Ashish Chandorkar', 'Pune', '411021', `ashish.chandorkar${PC}`, VIMAN_NAGAR],
  ['Maharashtra', 'branch', '', 'Mr. Sapan Ghugre', 'Pune', '411021', `sapan.ghugre${PC}`, VIMAN_NAGAR],
  ['Maharashtra', 'branch', '', 'Mr. Aniket Khandale', 'Pune', '411039', '', 'Sr No 1875, Office No 2, Ground Floor, Shree Balaji Prasad Appt., Sadashiv Peth, Natu Baug, Pune - 411030'],
  ['Maharashtra', 'branch', '', 'Mr. Amritesh Agarwal', 'Pune', '411021', `amritesh.agrawal${PC}`, VIMAN_NAGAR],
  ['Maharashtra', 'branch', '', 'Mr. Rahul Sawdekar', 'Pune', '411021', `rahul.sawdekar${PC}`, VIMAN_NAGAR],
  ['Maharashtra', 'channel', '', 'Mr. Vibhuti Pandey', 'Pune', '411011', `vibhuti.pandey${PC}`, '2nd Floor, Office No. 205-206, Block 3, Lloyds Chambers, Near Maldhakka Chowk, Mangalwar Peth, Pune - 411011'],
  ['Maharashtra', 'branch', '', 'Mr. Pankaj Kohle', 'Nagpur', '440030', 'excelworld2010@gmail.com', 'Plot No. 28, 29, Flat No. 101 & 102, First Floor, Rising Enclave, Om Nagar, Koradi Road, Nagpur - 440030 (Near Tiwari Aata Chakki, P.O. Mankapur)'],
  ['Maharashtra', 'branch', '', 'Mr. Ravi Shrote', 'Nagpur', '440010', `ravi.shrote${PC}`, 'Plot No-143, 3rd Floor, Thakre House, Near MLA Vikas Thakre Office, Abhyankar Nagar, Nagpur - 440010'],
  ['Maharashtra', 'branch', '', 'Mr. Mangesh Aware', 'Nashik', '422306', 'mamarketing7161@gmail.com', 'Shop No. 47, Tuljabhawani Complex, Vinchur Road, Lasalgaon, Tal. Niphad, 422306'],
  ['Maharashtra', 'channel', '', 'Mr. Yogesh Shinde', 'Nashik', '422002', 'aadrikanashikmain@gmail.com', 'Nilkamal Co-Op Hsg Society, A Wing, Ground Floor, Behind Kabara Showroom, Near Rani Dairy, Pandit Colony, Sharanpur Road, Nashik'],
  ['Maharashtra', 'branch', '', 'Mr. Darshan Shankar Mardhekar', 'Mumbai', '400092', 'orangecapital20@gmail.com', '14, Sumer 1, Opp. Kalyan Jewellers, Near Federal Bank, Borivali West, Mumbai 400092'],
  ['Maharashtra', 'channel', '', 'Mahi Patil', 'Shahada', '425410', 'scfinance66@gmail.com', 'Shop No. 9, First Floor, C-Square, Near Patel Residency, Shahada, MH - 425410'],

  // ---- Rajasthan ----
  ['Rajasthan', 'branch', '', 'Mr. Devesh Mathur', 'Jaipur', '302001', `devesh.mathur${PC}`, 'P. No. D-36-A, Sobhas, Near Pizza Lab, Opp. Alokik Heights, Ahinsa Circle, Panch Batti, C Scheme'],
  ['Rajasthan', 'branch', '', 'Mr. Suraj Uttam', 'Jaipur', '302001', `suraj.uttam${PC}`, '209, Okay Plus Tower, 2nd Floor, Plot No 5, Hathroi Gari, Govt. Hostel, Ajmer Road, Jaipur - 302001'],
  ['Rajasthan', 'branch', '', 'Mr. Sanjay Khan', 'Jaipur', '302021', `sanjay.khan${PC}`, 'Office No. UG-11, Crown Square, Gandhi Path, Above Agarwal Caterers, Vaishali Nagar, Jaipur - 302021'],

  // ---- South ----
  ['Telangana', 'branch', '', 'Mr. Idrish Khan', 'Hyderabad', '500016', `idrish.khan${PC}`, 'H No 6-3-865/1/2, Flat No 304, 4th Floor, Green Lands Apartment, Beside RBL Bank'],
  ['Kerala', 'branch', '', 'Mr. Sajin Sanjeev', 'Cochin', '682015', `sajin.sajeev${PC}`, 'Business Communication Center, 2nd Floor, Chiramel Chambers, Kurisupally Road, Ravipuram'],
  ['Tamil Nadu', 'branch', '', 'Mr. SR Sathya', 'Coimbatore', '641009', `sathya.sr${PC}`, '2nd Floor, 1A, Chitramahal, Swarnambika Layout, Ramnagar, Coimbatore, Tamil Nadu'],
  ['Tamil Nadu', 'branch', '', 'Mr. G Suresh Kumar & Mr. Bala Saha', 'Chennai', '600028', 'pblfinserve@gmail.com', '31, 2nd Floor, Devanathan Street, Mandaveli, Chennai 600028'],
  ['Tamil Nadu', 'branch', '', 'Mr. Magesh', 'Chennai', '600040', 'magesh115511@gmail.com, gajsel@yahoo.co.in', 'No 74, 3rd & 4th Floor, 5th Ave, V Block, Anna Nagar, Chennai, Tamil Nadu - 600040'],
  ['Tamil Nadu', 'branch', '', 'Mr. Gokul Sonu', 'Ambur', '635802', 'gokulsonuu@gmail.com', 'No. 36, 1st Floor, Near Thyro Plus Lab, Bye-Pass Road, Ambur - 635802, Tirupathur Dt., T.N.'],
  ['Andhra Pradesh', 'branch', '', 'Mr. K. Prakash', 'Nellore', '524001', 'kovuruprakash1984@gmail.com', '2nd Floor, Savitri Nagar, Opp. Subha Gas Agency, Yedayapalem, Nellore-4 - 524001'],
  ['Goa', 'branch', '', 'Mr. Rupesh Popkar', 'Panaji, Goa', '403001', `rupesh.popkar${PC}`, 'House No 12/34, C-11, First Floor, Padmavati Towers, Office No F/17, 18th June Road'],

  // ---- Bihar ----
  ['Bihar', 'channel', '', 'Mr. Shubham Burman', 'Muzaffarpur', '842002', `subham.burman${PC}`, 'Kalambag Road, Aghoriya Bazar, Professor Colony, Office Near Apollo Diagnostic'],
  ['Bihar', 'channel', '', 'Mr. Rajeev Ranjan', 'Patna', '800001', `rajeev${PC}`, 'Office No. 512, Aashiana Tower, Exhibition Road, Patna - 800001 / Office 1, Shivam Complex, Near Nalanda Medical College, Kankarbagh Road, Patna - 800020'],
  ['Bihar', 'branch', '', 'Mr. Sanjeet Raj', 'Patna', '800001', `dheeraj.roy${PC}`, 'B-83, 1st Floor, Maurya Lok Complex, New Dak Bungalow Road'],
  ['Bihar', 'branch', '', 'Aadarsh Shreevastava', 'Patna', '800020', '', '4B, 4th Floor, Anand Tower, Exhibition Road, Patna 800001, Opposite ICICI Bank'],
  ['Bihar', 'branch', '', 'Mr. Vishal', 'Purnia', '854301', 'simanchalloanbazar@gmail.com', 'Simanchal Loan Bazar, NH-31, Jail Chowk, Near Domino’s Pizza, Purnia, Bihar - 854301'],
  ['Bihar', 'branch', '', 'Mr. Shyam Kumar', 'Motihari', '', `shyam.kumar${PC}`, 'In front of Om Sai Dharam Kata, Near TATA Motors, Bettiah Road'],

  // ---- West Bengal ----
  ['West Bengal', 'branch', '', 'Mr. Suraj Kumar Singh', 'Kolkata', '700012', '', '2nd Floor, 41 Chittaranjan Avenue, Kolkata 700012'],
  ['West Bengal', 'branch', '', 'Mr. Rajesh Shaw', 'Kolkata', '700012', `rajesh.shaw${PC}`, '35, C.R. Avenue, Ground Floor, Room No 6/3'],
  ['West Bengal', 'branch', '', 'Mr. Rakesh Verma', 'Kolkata', '700001', `rakesh.verma${PC}`, 'Parker’s Consulting & Ventures Pvt Ltd, 2 No, Sir Hari Ram Goenka Street, 5th Floor, Burra Bazaar, Kolkata - 700007'],
  ['West Bengal', 'branch', '', 'Mr. Shouvik Indu', 'Kolkata', '700071', 'shouvikindia@gmail.com', 'Chatterjee International Centre, 33A, Jawaharlal Nehru Road, 18th Floor, Flat No. A-2, Kolkata, West Bengal 700071'],
  ['West Bengal', 'branch', '', 'Mr. Subrata Adhikari', 'Kolkata', '700107', `subrata.adhikari${PC}`, 'DD-15, 1505 Rajdanga Main Road (1st Floor), Kasba, Near Acropolis Mall, Kolkata - 700107'],
  ['West Bengal', 'branch', '', 'Mr. Vijay K Sharma', 'Kolkata', '700013', `vijay.sharma${PC}`, COMMERCE_HOUSE],
  ['West Bengal', 'branch', '', 'Mr. SantPal Sharma', 'Kolkata', '700013', `santpal.sharma${PC}`, COMMERCE_HOUSE],
  ['West Bengal', 'branch', '', 'Mr. Debadrata Basu', 'Kolkata', '700025', 'sales@bmc.finserv.com', '13 Balaram Bose Ghat Road, Bhawanipore, Kolkata - 700025'],
  ['West Bengal', 'branch', '', 'Momita Kar', 'Satgachhia', '700055', `moumita.kar${PC}`, '2, Nohariram Goenka Street, 5th Floor, K C Saree Emporium Building'],

  // ---- Jharkhand ----
  ['Jharkhand', 'channel', '', 'Mr. Abhishek Sahu', 'Ranchi', '834001', `abhishek.sahu${PC}`, '1st Floor, Alokapuri Complex, Opposite Amrawati Complex'],
  ['Jharkhand', 'branch', '', 'Mr. Shubham Burman', 'Ranchi', '834001', `subham.burman${PC}`, '202 Estate, Behind Mangal Tower, Kantatoli'],
  ['Jharkhand', 'branch', '', 'Mr. Amit Singh', 'Ranchi', '834001', 'amitsingh6375@gmail.com', 'Cart Sarai Road, Beside Narayani Electric, Near Leather Wood, Upper Bazar, Ranchi, Jharkhand'],
  ['Jharkhand', 'branch', '', 'Mr. Suman Saurabh', 'Ranchi', '834001', `suman.saurabh${PC}`, '202 Estate Plaza, Mangal Tower, Kantatoli, Ranchi, Jharkhand 834001'],
  ['Jharkhand', 'branch', '', 'Mr. Santosh Kumar Bharti', 'Ranchi', '835222', '', 'Govind Nagar, Near Tilta Chowk, Post - Ratu, Ranchi - 835222'],
  ['Jharkhand', 'branch', '', 'Mr. Vikram Pandit', 'Giridih', '815316', `subham.burman${PC}`, 'Boro, PO Pachamba, PS Pachamba, Near Hawai Adda More, Giridih 815316'],
  ['Jharkhand', 'branch', '', 'Raja Babu Paswan', 'Dhanbad', '', 'rajnanda14895@gmail.com', '1st Floor, Simna Complex, Naya Bazar'],

  // ---- Odisha ----
  ['Odisha', 'channel', '', 'Mahendra Kumar Sahoo', 'Bhubaneswar', '751010', '', '2nd Floor, Sushma Complex, Rasulgarh, Near Axis Bank ATM, Bhubaneswar - 751010'],
  ['Odisha', 'branch', '', 'Mr. Bikas Sahoo', 'Bhubaneswar', '751010', `bikash.sahoo${PC}`, '1st Floor, Plot No-549/1653, Near Saheed Nagar Level Crossing, Bomikhal, Bhubaneswar - 751010'],
  ['Odisha', 'branch', '', 'Mr. Santosh Sahu', 'Bhubaneswar', '751016', 'sant.k.sahoo21@gmail.com', 'Plot No. 27, 2nd Floor, District Centre, Chandrasekharpur, Bhubaneswar, Khurda - 751016'],
].map(([region, kind, reportsTo, person, city, pincode, email, address]) => ({ region, kind, reportsTo, person, city, pincode, email, address }))
