import { getMonitoringStatus, forceMonitoringCheck } from './decryptorAgent';

/* ===========================
   MONITORING STATUS CHECKER
   Use this to see monitoring updates and status
=========================== */

export async function showMonitoringStatus() {
  console.log("\n" + "=".repeat(70));
  console.log("📊 DECRYPTOR MONITORING STATUS");
  console.log("=".repeat(70));
  
  const status = await getMonitoringStatus();
  
  if (!status) {
    console.log("\n❌ NO MONITORING DATA FOUND");
    console.log("   Monitoring has not been initialized yet.");
    console.log("   Run any decryptor search to start monitoring.\n");
    return null;
  }
  
  // Calculate time information
  const lastCheck = new Date(status.lastCheck);
  const nextCheck = new Date(status.nextCheck);
  const now = new Date();
  
  const timeSinceLastCheck = now.getTime() - lastCheck.getTime();
  const timeUntilNextCheck = nextCheck.getTime() - now.getTime();
  
  const hoursSinceLastCheck = (timeSinceLastCheck / (1000 * 60 * 60)).toFixed(1);
  const hoursUntilNextCheck = (timeUntilNextCheck / (1000 * 60 * 60)).toFixed(1);
  
  console.log("\n📅 TIMING INFORMATION:");
  console.log(`   Last Check:     ${lastCheck.toLocaleString()}`);
  console.log(`   Next Check:     ${nextCheck.toLocaleString()}`);
  console.log(`   Current Time:   ${now.toLocaleString()}`);
  console.log(`   Time Since:     ${hoursSinceLastCheck} hours ago`);
  console.log(`   Time Until:     ${hoursUntilNextCheck} hours`);
  
  console.log("\n📈 STATISTICS:");
  console.log(`   Total Checks:   #${status.checkCount}`);
  console.log(`   Total Tools:    ${status.decryptorCount} decryptors found`);
  console.log(`   New Tools:      ${status.newDecryptors.length} added in last check`);
  console.log(`   Sources:        ${status.sources.length} (${status.sources.join(', ')})`);
  
  // Show if update is due
  console.log("\n🔄 UPDATE STATUS:");
  if (timeUntilNextCheck <= 0) {
    console.log(`   ⚠️  UPDATE OVERDUE by ${Math.abs(parseFloat(hoursUntilNextCheck))} hours`);
    console.log(`   ℹ️  Next search will trigger automatic update`);
  } else {
    console.log(`   ✅ ON SCHEDULE - ${hoursUntilNextCheck} hours until next update`);
  }
  
  // Show new decryptors if any
  if (status.newDecryptors.length > 0) {
    console.log("\n🆕 NEW DECRYPTORS DETECTED IN LAST CHECK:");
    status.newDecryptors.forEach((tool, i) => {
      console.log(`   ${i + 1}. ${tool.name} (${tool.source})`);
      console.log(`      URL: ${tool.url}`);
      if (tool.familyFromUrl) {
        console.log(`      Family: ${tool.familyFromUrl}`);
      }
    });
  } else {
    console.log("\n✓ No new decryptors detected in last check");
  }
  
  console.log("\n" + "=".repeat(70) + "\n");
  
  return status;
}

// Function to force an immediate monitoring check (useful for testing)
export async function forceUpdate() {
  console.log("\n🔄 FORCING IMMEDIATE MONITORING UPDATE...\n");
  const result = await forceMonitoringCheck();
  
  if (result) {
    console.log("✅ Update Complete!");
    console.log(`   Tools Found: ${result.decryptorCount}`);
    console.log(`   New Tools: ${result.newDecryptors.length}`);
    
    if (result.newDecryptors.length > 0) {
      console.log("\n🆕 NEW DECRYPTORS:");
      result.newDecryptors.forEach((tool, i) => {
        console.log(`   ${i + 1}. ${tool.name} (${tool.source})`);
      });
    }
  } else {
    console.log("❌ Update failed");
  }
  
  return result;
}

/* ===========================
   USAGE EXAMPLES
=========================== */

// Example 1: Check monitoring status
// await showMonitoringStatus();

// Example 2: Force immediate update (for testing)
// await forceUpdate();

// Example 3: Get raw monitoring data
// const status = await getMonitoringStatus();
// console.log(status);