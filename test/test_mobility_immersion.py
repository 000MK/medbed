import json
import pytest
from http import HTTPStatus

# A common function to handle GET requests and assertions
def _common_get_api_test(client, endpoint):
    """
    [TestCase] A generic test function for GET requests using the Flask test client.
    
    It sends a GET request and asserts that the response is successful (HTTP 200 OK)
    and contains a JSON body.
    """
    print(f"\nEndpoint: {endpoint}")
    response = client.get(endpoint)
    
    # Assert the status code is 200 OK
    assert response.status_code == HTTPStatus.OK
    print(f"PASS: GET {endpoint} returned status code {response.status_code}")
    
    # Assert that the response contains valid JSON
    try:
        resp_json = response.json
        assert isinstance(resp_json, dict)
        print("PASS: Response body is valid JSON")
    except AttributeError:
        pytest.fail(f"FAIL: Response body is not valid JSON for endpoint {endpoint}")

    return resp_json

# The URL prefix for your API endpoints.
API_PREFIX = "/api"

# --- Test cases for the /mobility API ---
mobility_api_testcases = [
    {
        "endpoint": f"{API_PREFIX}/mobility",
        "assert_cases": {
            "message": lambda data: isinstance(data.get("message"), str),
            "pressure": lambda data: isinstance(data.get("pressure"), (int, float)),
            "results": lambda data: isinstance(data.get("results"), list)
        }
    }
]

@pytest.mark.parametrize("testcase", mobility_api_testcases)
def test_mobility_api(client, testcase):
    """[TestCase] manager mobility API"""
    endpoint = testcase["endpoint"]
    print(f"\nEndpoint: {endpoint}")
    # Use client.post() instead of client.get()
    response = client.post(endpoint)
    
    # Assert the status code is 200 OK
    assert response.status_code == HTTPStatus.OK
    print(f"PASS: POST {endpoint} returned status code {response.status_code}")
    
    resp_json = response.json
    for key, validator in testcase["assert_cases"].items():
        assert validator(resp_json), f"FAIL: Assertion failed for key '{key}'"
        print(f"PASS: Assertion passed for key '{key}'")


# --- Test cases for the /immersion API ---
immersion_api_testcases = [
    {
        "endpoint": f"{API_PREFIX}/immersion",
        "assert_cases": {
            # This has been updated to check for the correct key, "immersion_pressure"
            "immersion_pressure": lambda data: isinstance(data.get("immersion_pressure"), (int, float))
        }
    }
]

@pytest.mark.parametrize("testcase", immersion_api_testcases)
def test_immersion_api(client, testcase):
    """[TestCase] manager immersion API"""
    endpoint = testcase["endpoint"]
    resp_json = _common_get_api_test(client, endpoint)
    
    for key, validator in testcase["assert_cases"].items():
        assert validator(resp_json), f"FAIL: Assertion failed for key '{key}'"
        print(f"PASS: Assertion passed for key '{key}'")
