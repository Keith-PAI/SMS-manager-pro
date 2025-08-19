#!/usr/bin/env node

/**
 * Test runner script for SMS Manager Pro database tests
 * This script runs all database-related tests and provides detailed reporting
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Test configuration
const testConfig = {
  testTimeout: 30000, // 30 seconds
  coverage: true,
  verbose: true,
  setupFilesAfterEnv: ['<rootDir>/src/__tests__/setup.ts'],
};

// Test suites to run
const testSuites = [
  {
    name: 'Unit Tests',
    pattern: 'src/__tests__/DatabaseService.test.ts',
    description: 'Core functionality and CRUD operations'
  },
  {
    name: 'Integration Tests',
    pattern: 'src/__tests__/DatabaseService.integration.test.ts',
    description: 'Full workflow and data integrity tests'
  },
  {
    name: 'Performance Tests',
    pattern: 'src/__tests__/DatabaseService.performance.test.ts',
    description: 'Performance benchmarks and optimization validation'
  }
];

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

function colorize(text, color) {
  return `${colors[color]}${text}${colors.reset}`;
}

function printHeader(title) {
  const border = '='.repeat(60);
  console.log(colorize(border, 'cyan'));
  console.log(colorize(`  ${title}`, 'bright'));
  console.log(colorize(border, 'cyan'));
}

function printSubHeader(title) {
  console.log(colorize(`\n--- ${title} ---`, 'yellow'));
}

function runTestSuite(suite, options = {}) {
  const jestCommand = [
    'npx jest',
    suite.pattern,
    '--testTimeout=' + testConfig.testTimeout,
    testConfig.verbose ? '--verbose' : '',
    options.coverage ? '--coverage' : '',
    options.watch ? '--watch' : '',
    '--silent=false'
  ].filter(Boolean).join(' ');

  console.log(colorize(`Running: ${jestCommand}`, 'blue'));
  
  try {
    const output = execSync(jestCommand, { 
      encoding: 'utf8',
      stdio: 'inherit',
      timeout: testConfig.testTimeout + 5000 // Extra buffer time
    });
    
    return { success: true, output };
  } catch (error) {
    return { 
      success: false, 
      error: error.message,
      code: error.status 
    };
  }
}

function generateTestReport(results) {
  printSubHeader('Test Summary Report');
  
  const totalSuites = results.length;
  const passedSuites = results.filter(r => r.success).length;
  const failedSuites = totalSuites - passedSuites;
  
  console.log(`Total Test Suites: ${totalSuites}`);
  console.log(colorize(`Passed: ${passedSuites}`, 'green'));
  if (failedSuites > 0) {
    console.log(colorize(`Failed: ${failedSuites}`, 'red'));
  }
  
  console.log('\nDetailed Results:');
  results.forEach((result, index) => {
    const suite = testSuites[index];
    const status = result.success ? 
      colorize('✓ PASSED', 'green') : 
      colorize('✗ FAILED', 'red');
    
    console.log(`  ${status} ${suite.name} - ${suite.description}`);
    
    if (!result.success) {
      console.log(colorize(`    Error: ${result.error}`, 'red'));
    }
  });
  
  return { totalSuites, passedSuites, failedSuites };
}

function checkPrerequisites() {
  printSubHeader('Checking Prerequisites');
  
  // Check if Jest is available
  try {
    execSync('npx jest --version', { stdio: 'pipe' });
    console.log(colorize('✓ Jest is available', 'green'));
  } catch (error) {
    console.log(colorize('✗ Jest is not available', 'red'));
    console.log('Please install Jest: npm install --save-dev jest');
    process.exit(1);
  }
  
  // Check if test files exist
  const missingFiles = [];
  testSuites.forEach(suite => {
    const testPath = path.resolve(suite.pattern);
    if (!fs.existsSync(testPath)) {
      missingFiles.push(suite.pattern);
    }
  });
  
  if (missingFiles.length > 0) {
    console.log(colorize('✗ Missing test files:', 'red'));
    missingFiles.forEach(file => console.log(`  - ${file}`));
    process.exit(1);
  }
  
  console.log(colorize('✓ All test files are present', 'green'));
}

function main() {
  const args = process.argv.slice(2);
  const options = {
    coverage: args.includes('--coverage'),
    watch: args.includes('--watch'),
    help: args.includes('--help') || args.includes('-h'),
  };
  
  if (options.help) {
    console.log('Usage: node run-tests.js [options]');
    console.log('Options:');
    console.log('  --coverage    Generate test coverage report');
    console.log('  --watch       Run tests in watch mode');
    console.log('  --help, -h    Show this help message');
    return;
  }
  
  printHeader('SMS Manager Pro - Database Test Suite');
  
  console.log('This test suite validates:');
  console.log('• Database operations and CRUD functionality');
  console.log('• Performance optimization and indexing');
  console.log('• Error handling and recovery mechanisms');
  console.log('• Cache management and memory efficiency');
  console.log('• Data integrity and validation');
  
  checkPrerequisites();
  
  if (options.watch) {
    console.log(colorize('\nRunning in watch mode...', 'yellow'));
    console.log('Press Ctrl+C to exit\n');
  }
  
  const results = [];
  
  for (let i = 0; i < testSuites.length; i++) {
    const suite = testSuites[i];
    
    printSubHeader(`${suite.name} (${i + 1}/${testSuites.length})`);
    console.log(`Description: ${suite.description}`);
    
    const result = runTestSuite(suite, options);
    results.push(result);
    
    if (!result.success && !options.watch) {
      console.log(colorize(`\nStopping test execution due to failure in ${suite.name}`, 'red'));
      break;
    }
  }
  
  if (!options.watch) {
    const summary = generateTestReport(results);
    
    printSubHeader('Performance Recommendations');
    console.log('• Monitor query execution times in production');
    console.log('• Use pagination for large datasets');
    console.log('• Enable caching for frequently accessed data');
    console.log('• Run database optimization periodically');
    console.log('• Clean up old data based on retention policies');
    
    if (summary.failedSuites > 0) {
      console.log(colorize('\n🚨 Some tests failed. Please review and fix issues before deployment.', 'red'));
      process.exit(1);
    } else {
      console.log(colorize('\n🎉 All tests passed! Database is ready for production.', 'green'));
    }
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  runTestSuite,
  testSuites,
  colorize
};