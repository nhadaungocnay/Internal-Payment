/**
 * scriptedFieldSum.groovy
 *
 * This is a script for Scripted custom field that calculates sum of all the numbers in specified column of the TGE grid.
 *
 * Configuration:
 * - tgeCustomFieldName - name of the grid custom field that will be used for calculation
 * - columnNameToSum - column name which will be used to get data for sum calculation
 */
import com.atlassian.crowd.embedded.api.User
import com.atlassian.jira.component.ComponentAccessor
import com.atlassian.jira.issue.CustomFieldManager
import com.atlassian.jira.issue.fields.CustomField
import com.atlassian.jira.security.JiraAuthenticationContext
import com.atlassian.jira.user.ApplicationUser
import com.atlassian.jira.issue.util.DefaultIssueChangeHolder
import com.atlassian.plugin.PluginAccessor
import org.apache.log4j.Logger
import com.atlassian.jira.issue.ModifiedValue
import java.text.DecimalFormat

 
// set up logger
Logger log = Logger.getLogger("com.idalko.scripts");
 
// configuration (update it to match your JIRA settings)
String tgeCustomFieldName = "Bang ke chi phi";
String columnNameToSum = "st";
 
// find TGE custom field
CustomFieldManager customFieldManager = ComponentAccessor.getOSGiComponentInstanceOfType(CustomFieldManager.class);
CustomField tgeCustomField = customFieldManager.getCustomFieldObjectByName(tgeCustomFieldName);
Long tgeCustomFieldIdLong = tgeCustomField.getIdAsLong();
 
// get current user
JiraAuthenticationContext jiraAuthenticationContext = ComponentAccessor.getOSGiComponentInstanceOfType(JiraAuthenticationContext.class);
Object userObject = jiraAuthenticationContext.getLoggedInUser();
User user = userObject instanceof ApplicationUser ? ((ApplicationUser) userObject).getDirectoryUser() : (User) userObject
 
// read the grid data
PluginAccessor pluginAccessor = ComponentAccessor.getPluginAccessor();
Class dataManagerClass = pluginAccessor.getClassLoader().findClass("com.idalko.jira.plugins.igrid.api.data.TGEGridTableDataManager");
def tgeGridDataManager = ComponentAccessor.getOSGiComponentInstanceOfType(dataManagerClass);
Set<String> columnNames = new HashSet<String>();
columnNames.add(columnNameToSum);
List<Map<String, Object>> gridData = new ArrayList<Map<String, Object>>();
try {
    def callResult = tgeGridDataManager.readGridData(issue.getId(), tgeCustomFieldIdLong, null, columnNames, 0, 100, user);
    gridData = callResult.getValues();
    log.debug("Grid ID=" + tgeCustomFieldIdLong + " content: " + gridData + "\n");
} catch (Exception e) {
    log.debug("Grid ID=" + tgeCustomFieldIdLong + " data cannot be retrieved: " + e.getMessage() + "\n");
}
 
// calculate sum
double sum = 0;
for (Map<String, Object> row : gridData) {
    Object rowValue = row.get(columnNameToSum);
    if (rowValue instanceof Map) {
        rowValue = ((Map) rowValue).get("value");
    }
 
    Number rowNumber = null;
    if (rowValue instanceof Number) {
        rowNumber = (Number) rowValue;
    } else {
        String rowString = rowValue.toString();
        rowNumber = Double.parseDouble(rowString);
    }
    sum += rowNumber.doubleValue();
}
String customField_nam = "Tong cong";
DefaultIssueChangeHolder changeHolder_nam = new DefaultIssueChangeHolder();
CustomFieldManager customFieldManager_nam = ComponentAccessor.getCustomFieldManager();
CustomField cf_nam = customFieldManager_nam.getCustomFieldObjectByName(customField_nam);

Double currValue_nam = (Double)cf_nam.getValue(issue);
Double newValue_nam= sum;

cf_nam.updateValue(null, issue, new ModifiedValue(currValue_nam,newValue_nam), changeHolder_nam);

static String ReadNumber(double Number)
{
int i=0;;
String mTemp="";
String mNumText="";
int mGroup;
String mDigit;

DecimalFormat df = new DecimalFormat("###");
    
String sNumber=df.format(Number);
int mLen = sNumber.length();

while (i < mLen)
{
    mDigit=sNumber.substring(i,i+1);
    if (mDigit=="0") mNumText="không";
 else if (mDigit=="1") mNumText="một";
    else if (mDigit=="2") mNumText="hai";
    else if (mDigit=="3") mNumText="ba";
    else if (mDigit=="4") mNumText="bốn";
    else if (mDigit=="5") mNumText="năm";
    else if (mDigit=="6") mNumText="sáu";
    else if (mDigit=="7") mNumText="bảy";
    else if (mDigit=="8") mNumText="tám";
    else if (mDigit=="9") mNumText="chín";
 
 mTemp = mTemp +" "+ mNumText;
  
 if (i < (mLen -1))
 {
    mGroup=(mLen -1 - i) % 9;
  
     if (mGroup==0)
     {
         mTemp = mTemp + " tỷ";
  
         if (sNumber.substring(i+1,i+4) == "000")
             i = i + 3;
  
         if (sNumber.substring(i + 1 , i + 4) == "000")
             i = i + 3;
  
         if (sNumber.substring(i + 1 , i + 4) == "000")
             i = i + 3;
        }
        else if (mGroup==6)
        {
         mTemp = mTemp +" triệu";
  
         if (sNumber.substring(i + 1 , i + 4) == "000")
             i = i + 3;
  
         if(sNumber.substring(i + 1 , i + 4) == "000")
                i = i + 3;
     }
     else if (mGroup==3)
     {
         mTemp = mTemp + " nghìn";
  
         if(sNumber.substring(i + 1 , i + 4) == "000")
             i = i + 3;
        }
        else
        {
            mGroup=(mLen -1 - i) % 3;
  
         if (mGroup==2)    
             mTemp = mTemp + " trăm";

         else if (mGroup==1)
             mTemp = mTemp + " mươi";  
        }
 }
 i=i+1;
}
//Loại bỏ trường hợp x00
  
mTemp = mTemp.replaceAll("không mươi không", "");
  
//Loại bỏ trường hợp 00x
  
mTemp = mTemp.replaceAll("không mươi", "lẻ ");
  
//Loại bỏ trường hợp x0, x>=2
  
mTemp = mTemp.replaceAll("mươi không", "mươi");
  
//Fix trường hợp 10
  
mTemp = mTemp.replaceAll("một mươi", "mười");
  
//Fix trường hợp x5, x>=2
  
mTemp = mTemp.replaceAll("mươi năm", "mươi lăm");
  
//Fix trường hợp x1, x>=2
  
mTemp = mTemp.replaceAll("mươi một", "mươi mốt");
  
//Fix trường hợp x15
  
mTemp = mTemp.replaceAll("mười năm", "mười lăm");
  
//Bỏ ký tự space
  
mTemp = mTemp.trim();
mTemp = mTemp.replaceAll("  ", " ");
//Viet hoa dau dong
String First =mTemp.substring(0,1).toUpperCase();
mTemp=First+mTemp.substring(1);
//return sNumber;
return mTemp;
}
String customField_bc = "Viet bang chu";
DefaultIssueChangeHolder changeHolder_bc = new DefaultIssueChangeHolder();
CustomFieldManager customFieldManager_bc = ComponentAccessor.getCustomFieldManager();
CustomField cf_bc = customFieldManager_bc.getCustomFieldObjectByName(customField_bc);

String currValue_bc = (String)cf_bc.getValue(issue);
String newValue_bc= ReadNumber(sum);

cf_bc.updateValue(null, issue, new ModifiedValue(currValue_bc,newValue_bc), changeHolder_bc);